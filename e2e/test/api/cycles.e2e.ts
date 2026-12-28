import { expect, test } from '../../testers/fixtures.js';

// At a gate the human may ask for changes in place of approving. The work then goes back to an
// earlier stage, the one its flow names, and goes round again: a new cycle. The human's note
// opens the cycle, and every earlier cycle stays on record.

const NOTE = 'Replay must be idempotent. Do not mint new idempotency keys.';

test.describe('requesting changes at a gate', () => {
  test('sends the work back to the stage its flow names, as the next cycle', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Review the tests');

    const sentBack = await api.requestChanges(work.id, NOTE);

    expect(sentBack).toMatchObject({
      state: 'working',
      needsYou: false,
      cycle: 2,
      stage: 'Plan',
      step: 'Write the plan',
    });
  });

  test('tells the agent why, and the guidance of the step it is back on', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Review the tests');

    await api.requestChanges(work.id, NOTE);

    const told = await agents.of(work).lastTold();
    expect(told).toContain(NOTE);
    expect(told).toContain('Review the tests');
    expect(told).toContain('Read the issue and the code it touches. Write a plan');
  });

  test('starts the new cycle with every step still to do', async ({ api, works }) => {
    const work = await works.addAt('Approve the code');

    await api.requestChanges(work.id, NOTE);

    expect(await works.steps(work)).toEqual({
      'Write the plan': 'working',
      'Approve the plan': 'not-started',
      'Write the tests first': 'not-started',
      'Review the tests': 'not-started',
      Implement: 'not-started',
      'Run the code-review agent': 'not-started',
      'Approve the code': 'not-started',
      Merge: 'not-started',
    });
  });

  test('remembers the gate it was sent back from, and where to', async ({ api, works }) => {
    const work = await works.addAt('Approve the code');

    const sentBack = await api.requestChanges(work.id, NOTE);

    expect(sentBack.sentBack).toEqual({ from: 'Approve the code', to: 'Plan', inCycle: 1 });
  });

  test('records the decision on the handoff that was judged', async ({ api, works }) => {
    const work = await works.addAt('Review the tests');

    await api.requestChanges(work.id, NOTE);

    const tests = (await api.handoffs(work.id)).find(
      (handoff) => handoff.step === 'Write the tests first',
    );
    expect(tests?.decision).toEqual({ kind: 'changes-requested', note: NOTE });
  });

  test('work that was never sent back says so', async ({ works }) => {
    const work = await works.addAt('Review the tests');

    expect(work.sentBack).toBeNull();
    expect(work.cycle).toBe(1);
  });
});

test.describe('the note', () => {
  test('is required: a request for changes without one is refused', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');

    await expect(api.requestChanges(work.id)).rejects.toMatchObject({
      status: 400,
      code: 'note_required',
    });
    await expect(api.requestChanges(work.id, '   ')).rejects.toMatchObject({
      status: 400,
      code: 'note_required',
    });
  });

  test('a refused request leaves the gate open', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');

    await api.requestChanges(work.id).catch(() => {});

    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      cycle: 1,
      step: 'Approve the plan',
    });
  });
});

test.describe('where the work returns to', () => {
  test('a gate with a stage of its own returns there, not to the flow’s', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the security review', { flow: 'hardened-change' });

    const sentBack = await api.requestChanges(work.id, 'Finding 2 is not fixed.');

    expect(sentBack).toMatchObject({ cycle: 2, stage: 'Implement', step: 'Implement' });
  });

  test('a gate may return to its own stage', async ({ api, works }) => {
    const work = await works.addAt('Approve the threat model', { flow: 'hardened-change' });

    const sentBack = await api.requestChanges(work.id, 'The replay attack is missing.');

    expect(sentBack).toMatchObject({
      cycle: 2,
      stage: 'Threat model',
      step: 'Draft the threat model',
    });
  });

  test('the steps before the stage it returns to stay done', async ({ api, works }) => {
    const work = await works.addAt('Approve the security review', { flow: 'hardened-change' });

    await api.requestChanges(work.id, 'Finding 2 is not fixed.');

    const steps = await works.steps(work);
    expect(steps['Approve the design']).toBe('done');
    expect(steps['Review the tests']).toBe('done');
    expect(steps.Implement).toBe('working');
    expect(steps['Run the security-review agent']).toBe('not-started');
  });

  test('a step that never goes back refuses a request for changes', async ({ api, works }) => {
    const work = await works.addAt('Merge');

    await expect(api.requestChanges(work.id, NOTE)).rejects.toMatchObject({
      status: 409,
      code: 'cannot_go_back',
    });
  });

  test('changes can only be requested at an open gate', async ({ api, works }) => {
    const work = await works.addAt('Implement');

    await expect(api.requestChanges(work.id, NOTE)).rejects.toMatchObject({
      status: 409,
      code: 'not_waiting',
    });
  });
});

test.describe('going round more than once', () => {
  test('each request for changes starts another cycle', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');

    await api.requestChanges(work.id, 'Use a token bucket.');
    await works.walkTo(work, 'Approve the plan');
    const third = await api.requestChanges(work.id, 'Per API key, not per workspace.');

    expect(third.cycle).toBe(3);
    expect(third.sentBack).toEqual({ from: 'Approve the plan', to: 'Plan', inCycle: 2 });
  });

  test('work that goes round can still finish', async ({ api, works }) => {
    const work = await works.addAt('Approve the code');
    await api.requestChanges(work.id, NOTE);

    const finished = await works.finish(work);

    expect(finished).toMatchObject({ state: 'done', cycle: 2 });
  });
});

test.describe('the history of a piece of work', () => {
  test('lists its cycles, newest first, and marks the current one', async ({ api, works }) => {
    const work = await works.addAt('Review the tests');
    await api.requestChanges(work.id, NOTE);

    const { cycles } = await api.history(work.id);

    expect(cycles.map((cycle) => [cycle.cycle, cycle.current])).toEqual([
      [2, true],
      [1, false],
    ]);
  });

  test('a cycle tells what happened in it, newest first, from the adding of the work', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');
    await api.approve(work.id, 'Good.');
    await works.walkTo(work, 'Review the tests');
    await api.requestChanges(work.id, NOTE);

    const { cycles } = await api.history(work.id);

    expect(cycles[1]?.events).toMatchObject([
      { what: 'changes-requested', step: 'Review the tests', by: 'you', note: NOTE },
      { what: 'step-done', step: 'Write the tests first', by: 'agent' },
      { what: 'approved', step: 'Approve the plan', by: 'you', note: 'Good.' },
      { what: 'step-done', step: 'Write the plan', by: 'agent' },
      { what: 'added', by: 'you' },
    ]);
  });

  test('the current cycle ends with what is happening now', async ({ api, works }) => {
    const work = await works.addAt('Review the tests');
    await api.requestChanges(work.id, NOTE);

    const { cycles } = await api.history(work.id);

    expect(cycles[0]?.events).toMatchObject([
      { what: 'now', stage: 'Plan', step: 'Write the plan' },
    ]);
  });

  test('each decision points at the handoff that was judged', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');
    const [plan] = await api.handoffs(work.id);
    await api.approve(work.id);

    const { cycles } = await api.history(work.id);

    expect(cycles[0]?.events.find((event) => event.what === 'approved')?.handoff).toBe(plan?.id);
  });

  test('completing a step of the human’s own is told as marking it done', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Merge');
    await api.approve(work.id);

    const { cycles } = await api.history(work.id);

    expect(cycles[0]?.events[0]).toMatchObject({ what: 'marked-done', step: 'Merge', by: 'you' });
  });
});

test.describe('the handoffs of every cycle', () => {
  test('can all still be read, newest first', async ({ api, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    await agents.of(work).handsOver({ title: 'Plan written' });
    await api.requestChanges(work.id, 'Replays must keep their key.');
    await agents.of(work).handsOver({ title: 'Plan revised: replays keep their key' });

    const handoffs = await api.handoffs(work.id);

    expect(handoffs.map((handoff) => [handoff.cycle, handoff.title])).toEqual([
      [2, 'Plan revised: replays keep their key'],
      [1, 'Plan written'],
    ]);
  });

  test('the open gate shows the handoff of the current cycle', async ({ api, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    await agents.of(work).handsOver({ title: 'Plan written' });
    await api.requestChanges(work.id, 'Replays must keep their key.');
    await agents.of(work).handsOver({ title: 'Plan revised: replays keep their key' });

    expect((await api.work(work.id)).handoff?.title).toBe('Plan revised: replays keep their key');
  });
});
