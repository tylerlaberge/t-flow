import type { EntryOf } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// The human can pause an agent and resume it, interrupt what it is doing, retry it after a
// failure, and remove a piece of work altogether.

test.describe('pausing', () => {
  test('stops the agent until it is resumed', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    const paused = await api.pause(work.id);

    expect(paused).toMatchObject({ state: 'paused', needsYou: false, step: 'Implement' });
    await expect(agents.of(work).says('Still going.')).rejects.toMatchObject({
      status: 409,
      code: 'not_working',
    });
  });

  test('stops the tool call that was running', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });

    await api.pause(work.id);

    const call = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'tool'> => entry.kind === 'tool')
      .at(-1);
    expect(call?.state).toBe('interrupted');
  });

  test('marks its step as paused, and says so on the live line', async ({ api, works }) => {
    const work = await works.addAt('Implement');

    const paused = await api.pause(work.id);

    expect((await works.steps(work)).Implement).toBe('paused');
    expect(paused.live).toContain('You paused it');
  });

  test('an agent that is asking can be paused too, and keeps its question', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks('Fix it here?', ['Yes', 'No']);

    await api.pause(work.id);
    const resumed = await api.resume(work.id);

    expect(resumed).toMatchObject({ state: 'asking', question: { question: 'Fix it here?' } });
  });

  test('is refused for work whose agent is not running', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');

    await expect(api.pause(work.id)).rejects.toMatchObject({ status: 409, code: 'not_running' });
  });
});

test.describe('resuming', () => {
  test('sets the agent to work again on the step it was on', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await api.pause(work.id);
    const toldBefore = await agents.of(work).told();

    const resumed = await api.resume(work.id);

    expect(resumed).toMatchObject({ state: 'working', step: 'Implement' });
    expect(await agents.of(work).told()).toHaveLength(toldBefore.length + 1);
    expect(await agents.of(work).lastTold()).toContain('paused');
    await agents.of(work).says('Picking up where I stopped.');
  });

  test('is refused for work that is neither paused nor interrupted', async ({ api, works }) => {
    const work = await works.addAt('Implement');

    await expect(api.resume(work.id)).rejects.toMatchObject({ status: 409, code: 'not_paused' });
  });

  test('both are marked in the transcript', async ({ api, works }) => {
    const work = await works.addAt('Implement');

    await api.pause(work.id);
    await api.resume(work.id);

    const markers = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'marker'> => entry.kind === 'marker')
      .map((entry) => entry.marker);
    expect(markers.slice(-2)).toEqual(['paused', 'resumed']);
  });
});

test.describe('interrupting', () => {
  test('stops what the agent is doing and waits for the human’s next message', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });

    const interrupted = await api.interrupt(work.id);

    expect(interrupted).toMatchObject({
      state: 'asking',
      needsYou: true,
      step: 'Implement',
      question: { kind: 'reply', options: [] },
    });
    expect(interrupted.question?.question).toContain('You interrupted');
  });

  test('stops the tool call that was running, and marks the moment', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });

    await api.interrupt(work.id);

    const { entries } = await api.session(work.id);
    expect(entries.find((entry) => entry.kind === 'tool')).toMatchObject({ state: 'interrupted' });
    expect(entries.at(-1)).toMatchObject({ kind: 'marker', marker: 'interrupted' });
  });

  test('the next message sets the agent to work again', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await api.interrupt(work.id);

    await api.say(work.id, 'Run only the replay tests.');

    expect(await api.work(work.id)).toMatchObject({ state: 'working', step: 'Implement' });
    expect(await agents.of(work).heard()).toEqual(['Run only the replay tests.']);
  });

  test('is refused when the agent is not working', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');

    await expect(api.interrupt(work.id)).rejects.toMatchObject({
      status: 409,
      code: 'not_running',
    });
  });
});

test.describe('a failure', () => {
  const ERROR = 'API error 529: overloaded. Gave up after 5 retries.';

  test('stops the work and says why', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).fails(ERROR);

    expect(await api.work(work.id)).toMatchObject({
      state: 'failed',
      needsYou: true,
      step: 'Implement',
      failure: ERROR,
      live: ERROR,
    });
    expect((await works.steps(work)).Implement).toBe('failed');
  });

  test('is marked in the transcript with the error', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).fails(ERROR);

    expect((await api.session(work.id)).entries.at(-1)).toMatchObject({
      kind: 'marker',
      marker: 'failed',
      note: ERROR,
    });
  });

  test('retrying sets the agent to work again on the same step', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).fails(ERROR);
    const toldBefore = await agents.of(work).told();

    const retried = await api.retry(work.id);

    expect(retried).toMatchObject({ state: 'working', step: 'Implement', failure: null });
    expect(await agents.of(work).told()).toHaveLength(toldBefore.length + 1);
    expect(await agents.of(work).lastTold()).toContain(ERROR);
    expect(
      (await api.session(work.id)).entries.some(
        (entry) => entry.kind === 'marker' && entry.marker === 'retried',
      ),
    ).toBe(true);
  });

  test('only failed work can be retried', async ({ api, works }) => {
    const work = await works.addAt('Implement');

    await expect(api.retry(work.id)).rejects.toMatchObject({ status: 409, code: 'not_failed' });
  });
});

test.describe('removing work', () => {
  test('takes it off the list for good', async ({ api, works }) => {
    const kept = await works.add('Rate-limit the events API per API key');
    const removed = await works.add('CSV export for the delivery log');

    await api.removeWork(removed.id);

    expect((await api.listWork()).map((work) => work.id)).toEqual([kept.id]);
    await expect(api.work(removed.id)).rejects.toMatchObject({ status: 404, code: 'not_found' });
  });

  test('stops its agent', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    await api.removeWork(work.id);

    await expect(agents.of(work).says('Still here?')).rejects.toMatchObject({ status: 404 });
  });

  test('discards its worktree, and a branch nothing was committed on', async ({
    api,
    works,
    project,
  }) => {
    const work = await works.addAt('Implement');

    await api.removeWork(work.id);

    expect(await project.worktrees()).toEqual([]);
    expect(await project.branches()).toEqual(['main']);
  });

  test('keeps a branch that has commits, so no committed work is lost', async ({
    api,
    works,
    project,
  }) => {
    const work = await works.addAt('Implement');
    await project.gitIn(work, 'commit', '--allow-empty', '--message', 'Add the tests');

    await api.removeWork(work.id);

    expect(await project.worktrees()).toEqual([]);
    expect(await project.branches()).toContain(work.branch);
  });

  test('works at any point: at a gate, while asking, when done', async ({ api, works, agents }) => {
    const atGate = await works.addAt('Approve the plan');
    const asking = await works.addAt('Implement');
    await agents.of(asking).asks('Fix it here?', ['Yes', 'No']);
    const done = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));

    await api.removeWork(atGate.id);
    await api.removeWork(asking.id);
    await api.removeWork(done.id);

    expect(await api.listWork()).toEqual([]);
  });

  test('is refused for work that does not exist', async ({ api }) => {
    await expect(api.removeWork('no-such-work')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});
