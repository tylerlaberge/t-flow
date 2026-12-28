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

test.describe('pausing work that is queued', () => {
  test.use({ agentLimit: 1 });

  test('takes it out of the queue until it is resumed, and the next moves up', async ({
    api,
    works,
  }) => {
    await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    const third = await works.add('Bump Node to 22');

    const paused = await api.pause(second.id);

    expect(paused).toMatchObject({ state: 'paused', queuePosition: null });
    expect((await api.work(third.id)).queuePosition).toBe(1);
  });

  test('lets it begin as it would have, once it is resumed and an agent is free', async ({
    api,
    works,
    agents,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await api.pause(second.id);
    await agents.of(first).handsOver({ title: 'Plan written' });
    expect((await api.work(second.id)).state).toBe('paused');

    const resumed = await api.resume(second.id);

    expect(resumed).toMatchObject({ state: 'working', step: 'Write the plan' });
    const [told, ...more] = await agents.of(second).told();
    expect(told).toContain('CSV export for the delivery log');
    expect(more).toEqual([]);
  });
});

// Pause all is one press for "stop everything". It pauses each piece of work that an agent is on or
// waits for, as if each had been paused by hand. It is no mode: what is added or approved after it
// starts as always, and any one of them can be resumed alone.

test.describe('pausing every agent at once', () => {
  test('pauses each that works, and each that asks, where it was', async ({
    api,
    works,
    agents,
  }) => {
    const working = await works.addAt('Implement');
    const asking = await works.add('CSV export for the delivery log');
    await agents.of(asking).asks('Which delimiter?', ['Comma', 'Tab']);

    const paused = await api.pauseAll();

    expect(paused.map(({ id, state, step }) => [id, state, step])).toEqual([
      [working.id, 'paused', 'Implement'],
      [asking.id, 'paused', 'Write the plan'],
    ]);
    expect((await api.listWork()).map(({ state }) => state)).toEqual(['paused', 'paused']);
    expect((await api.project()).agents.running).toBe(0);
    for (const work of paused) {
      expect(work.live).toContain('You paused it');
      await expect(agents.of(work).says('Still going.')).rejects.toMatchObject({
        code: 'not_working',
      });
    }
  });

  test('leaves the rest as it is: gates, failures, finished work', async ({
    api,
    works,
    agents,
  }) => {
    await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));
    await works.addAt('Approve the plan');
    const failed = await works.add('CSV export for the delivery log');
    await agents.of(failed).fails('API error 529: overloaded.');
    const before = await api.listWork();

    expect(await api.pauseAll()).toEqual([]);

    expect(await api.listWork()).toEqual(before);
  });

  test('is no mode: work that is added after it, or approved, starts as always', async ({
    api,
    works,
  }) => {
    const gate = await works.addAt('Approve the plan');
    await works.add('CSV export for the delivery log');
    await api.pauseAll();

    const approved = await api.approve(gate.id);
    const added = await works.add('Bump Node to 22');

    expect(approved).toMatchObject({ state: 'working', step: 'Write the tests first' });
    expect(added.state).toBe('working');
  });

  test('reaches the agents of every repository, and leaves work on hold as it is', async ({
    api,
    works,
    ledger,
  }) => {
    const mine = await works.add('Rate-limit the events API per API key');
    const gone = await ledger.works.add('Round half to even in the trial balance');
    expect((await api.pauseAll()).map(({ id }) => id)).toEqual([mine.id, gone.id]);
    expect((await api.resumeAll()).map(({ id }) => id)).toEqual([mine.id, gone.id]);
    await ledger.project.deleteLocalCopy();
    await expect
      .poll(async () => (await api.repositories()).map(({ standing }) => standing))
      .toEqual(['ready', 'not-there']);

    expect((await api.pauseAll()).map(({ id }) => id)).toEqual([mine.id]);

    expect((await api.work(gone.id)).state).toBe('working');
  });

  test('holds after a restart', async ({ api, works, server }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await api.pauseAll();

    await server.crashAndRestart();

    expect((await api.listWork()).map(({ state }) => state)).toEqual(['paused', 'paused']);
    expect((await api.project()).agents.running).toBe(0);
  });

  test.describe('while work is queued', () => {
    test.use({ agentLimit: 1 });

    test('pauses that too: none starts in the place that came free', async ({
      api,
      works,
      agents,
    }) => {
      const running = await works.add('Rate-limit the events API per API key');
      const queued = await works.add('CSV export for the delivery log');

      const paused = await api.pauseAll();

      expect(paused.map(({ id }) => id)).toEqual([running.id, queued.id]);
      expect((await api.listWork()).map(({ state }) => state)).toEqual(['paused', 'paused']);
      expect(await agents.of(queued).told()).toEqual([]);
      expect((await api.project()).agents).toEqual({ limit: 1, running: 0, queued: 0 });
    });
  });
});

test.describe('resuming all that is paused', () => {
  test('sets each agent going where it was, and one that asked asks again', async ({
    api,
    works,
    agents,
  }) => {
    const working = await works.addAt('Implement');
    const asking = await works.add('CSV export for the delivery log');
    await agents.of(asking).asks('Which delimiter?', ['Comma', 'Tab']);
    await api.pauseAll();

    const resumed = await api.resumeAll();

    expect(resumed.map(({ id, state }) => [id, state])).toEqual([
      [working.id, 'working'],
      [asking.id, 'asking'],
    ]);
    expect(await agents.of(working).lastTold()).toContain('paused');
    expect((await api.work(asking.id)).question?.question).toBe('Which delimiter?');
  });

  test('takes in what was paused by hand before', async ({ api, works }) => {
    const byHand = await works.add('Rate-limit the events API per API key');
    await api.pause(byHand.id);
    const other = await works.add('CSV export for the delivery log');
    await api.pauseAll();

    const resumed = await api.resumeAll();

    expect(resumed.map(({ id }) => id)).toEqual([byHand.id, other.id]);
  });

  test('changes nothing when nothing is paused', async ({ api, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.addAt('Approve the plan');
    const before = await api.listWork();

    expect(await api.resumeAll()).toEqual([]);

    expect(await api.listWork()).toEqual(before);
  });

  test.describe('with fewer places than work', () => {
    test.use({ agentLimit: 1 });

    test('gives the places to the oldest, and the rest wait in the queue', async ({
      api,
      works,
    }) => {
      const first = await works.add('Rate-limit the events API per API key');
      const second = await works.add('CSV export for the delivery log');
      const third = await works.add('Bump Node to 22');
      await api.pauseAll();

      const resumed = await api.resumeAll();

      expect(resumed.map(({ id, state, queuePosition }) => [id, state, queuePosition])).toEqual([
        [first.id, 'working', null],
        [second.id, 'queued', 1],
        [third.id, 'queued', 2],
      ]);
    });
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
