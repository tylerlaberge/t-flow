import type { ApiClient } from '../../testers/api/api-client.js';
import type { Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// Only so many agents run at once, over all repositories. Work that an agent was on may come together
// from several places: from a repository whose disk is plugged back in, from one you trust only now. The
// limit holds then too. Whoever finds no place
// queues, and goes on in its turn with what it had. A question stays in front of you meanwhile.
//
// Here `switchyard` is the repository T-Flow is started in, and `ledger` is another.

const QUESTION = { question: 'Per key or per workspace?', detail: null } as const;
const OPTIONS = ['Per key', 'Per workspace'];

const AT_WORK = ['working', 'asking'];

/** How many agents hold a place now, by the work itself and not by what the project counts. */
const running = (board: Work[]) => board.filter(({ state }) => AT_WORK.includes(state)).length;
const stateOf = (board: Work[], title: string) => board.find((work) => work.title === title)?.state;

/** Follows the board, and gives the most agents that ran at any moment since. */
async function mostRunning(api: ApiClient) {
  const events = await api.events();
  return async (): Promise<number> => {
    const counts = events.events
      .filter(({ type }) => type === 'project')
      .map(({ data }) => (data as { agents: { running: number } }).agents.running);
    events.close();
    return Math.max(...counts, (await api.project()).agents.running);
  };
}

test.describe('a repository that comes back with agents at work, when others run by now', () => {
  test.use({ agentLimit: 2 });

  test('has them queue, and go on as places come free', async ({
    project,
    server,
    ledger,
    others,
  }) => {
    const first = await ledger.works.add('Round half to even in the trial balance');
    const second = await ledger.works.add('Drop the unused currency table');
    await server.stop();
    const away = await ledger.project.moveTo('unplugged');
    const { api, agents } = await others.startIn(project);
    const mine = await api.in('switchyard').addWork({ description: 'Bump Node to 22' });
    await api.in('switchyard').addWork({ description: 'CSV export' });
    const most = await mostRunning(api);

    await away.moveTo('ledger');
    await new TFlowCli(project).start('--no-open');

    const back = await api.listWork();
    expect(running(back)).toBe(2);
    expect([first, second].map(({ title }) => stateOf(back, title))).toEqual(['queued', 'queued']);
    await agents.of(mine).handsOver({ title: 'Plan written' });
    expect((await api.work(first.id)).state).toBe('working');
    expect(await agents.of(first).lastTold()).toContain('restarted');
    expect((await api.work(second.id)).state).toBe('queued');
    expect(await most()).toBe(2);
  });
});

test.describe('a repository you trust only now, and that had an agent at work', () => {
  test.use({ agentLimit: 1 });

  test('has it queue while another holds the place', async ({ api, works, ledger }) => {
    const theirs = await ledger.works.add('Round half to even in the trial balance');
    await new TFlowCli(await ledger.project.moveTo('moved/ledger')).start('--no-open');
    const mine = await works.add('Bump Node to 22');
    expect([theirs.state, mine.state]).toEqual(['working', 'working']);

    await api.in('ledger').trust();

    const board = await api.listWork();
    expect(stateOf(board, theirs.title)).toBe('queued');
    expect(stateOf(board, mine.title)).toBe('working');
  });
});

test.describe('more questions than there may be agents', () => {
  test.use({ agentLimit: 1 });

  test('all stay in front of you, and who is answered goes on once there is a place for it', async ({
    project,
    server,
    agents: before,
    ledger,
    others,
  }) => {
    const theirs = await ledger.works.add('Round half to even in the trial balance');
    await before.of(theirs).asks(QUESTION.question, OPTIONS);
    await server.stop();
    const away = await ledger.project.moveTo('unplugged');
    const { api, agents } = await others.startIn(project);
    const mine = await api.in('switchyard').addWork({ description: 'Bump Node to 22' });
    await agents.of(mine).asks(QUESTION.question, OPTIONS);
    await away.moveTo('ledger');
    await new TFlowCli(project).start('--no-open');
    expect((await api.listWork()).map(({ state }) => state)).toEqual(['asking', 'asking']);

    const answered = await api.answer(theirs.id, { option: 'Per key' });
    const again = api.answer(theirs.id, { option: 'Per workspace' });

    expect(answered).toMatchObject({ state: 'queued', question: null, needsYou: false });
    await expect(again).rejects.toMatchObject({ code: 'no_question' });
    // Its agent has not heard the answer yet: an agent acts only once it was told something.
    await expect(agents.of(theirs).says('Per key, then.')).rejects.toThrow();
    expect(await api.answer(mine.id, { option: 'Per key' })).toMatchObject({ state: 'working' });
    await agents.of(mine).handsOver({ title: 'Done with that' });
    expect(await api.work(theirs.id)).toMatchObject({ state: 'working', question: null });
    await agents.of(theirs).says('Per key, then.');
  });
});
