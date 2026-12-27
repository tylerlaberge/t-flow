import { expect, test } from '../../testers/fixtures.js';

// Work moves through its flow one step at a time. The agent ends a step of its own by handing
// its work over. When the next step is the human's, the work stops there: a gate. The human
// approves, and the agent is told the next step. Nothing moves past a gate by itself.

test.describe('a handoff before a gate', () => {
  test('stops the work at the human’s step', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).handsOver({ title: 'Plan: rate-limit the events API per API key' });

    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      needsYou: true,
      stage: 'Plan',
      step: 'Approve the plan',
    });
  });

  test('shows the human what the agent handed over', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).handsOver({
      title: 'Plan: rate-limit the events API per API key',
      brief: 'Token bucket in Redis, 5 files, 2 open questions',
      summary: '## Goal\n\nHold `POST /v1/events` to **600 requests a minute** per API key.',
      links: [{ label: 'plan.md', url: 'https://github.com/quietloop/switchyard/blob/tf/plan.md' }],
    });

    const { handoff } = await api.work(work.id);
    expect(handoff).toMatchObject({
      cycle: 1,
      stage: 'Plan',
      step: 'Write the plan',
      title: 'Plan: rate-limit the events API per API key',
      brief: 'Token bucket in Redis, 5 files, 2 open questions',
      summary: '## Goal\n\nHold `POST /v1/events` to **600 requests a minute** per API key.',
      links: [{ label: 'plan.md', url: 'https://github.com/quietloop/switchyard/blob/tf/plan.md' }],
      decision: null,
    });
  });

  test('puts the handoff’s brief on the work’s live line', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).handsOver({
      title: 'Plan: rate-limit the events API per API key',
      brief: 'Token bucket in Redis, 5 files, 2 open questions',
    });

    expect((await api.work(work.id)).live).toBe('Token bucket in Redis, 5 files, 2 open questions');
  });

  test('needs a title', async ({ works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    const handingOver = agents.of(work).handsOver({ title: '' });

    await expect(handingOver).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
  });
});

test.describe('approving a gate', () => {
  test('starts the next step, and the agent is told its guidance', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');

    const approved = await api.approve(work.id);

    expect(approved).toMatchObject({
      state: 'working',
      needsYou: false,
      stage: 'TDD',
      step: 'Write the tests first',
      handoff: null,
    });
    const told = await agents.of(work).lastTold();
    expect(told).toContain('Write the tests first');
    expect(told).toContain('Use the tdd skill, first half.');
  });

  test('passes the human’s note on to the agent', async ({ api, works, agents }) => {
    const work = await works.addAt('Approve the plan');

    await api.approve(work.id, 'Good. Let requests through when Redis is down.');

    expect(await agents.of(work).lastTold()).toContain(
      'Good. Let requests through when Redis is down.',
    );
  });

  test('records the decision on the handoff that was judged', async ({ api, works }) => {
    const work = await works.addAt('Approve the plan');

    await api.approve(work.id, 'Good.');

    const [plan] = await api.handoffs(work.id);
    expect(plan).toMatchObject({
      step: 'Write the plan',
      decision: { kind: 'approved', note: 'Good.' },
    });
  });

  test('is refused when no gate is open', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await expect(api.approve(work.id)).rejects.toMatchObject({ status: 409, code: 'not_waiting' });
  });

  test('is refused for work that does not exist', async ({ api }) => {
    await expect(api.approve('no-such-work')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});

test.describe('a handoff with no gate after it', () => {
  test('moves the agent straight on to its next step', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).handsOver({ title: 'Implemented: 9 files, 1 recording' });

    expect(await api.work(work.id)).toMatchObject({
      state: 'working',
      needsYou: false,
      stage: 'Review',
      step: 'Run the code-review agent',
    });
    expect(await agents.of(work).lastTold()).toContain('Start the code-reviewer agent');
  });

  test('is kept, though nobody judged it', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).handsOver({ title: 'Implemented: 9 files, 1 recording' });

    const handoffs = await api.handoffs(work.id);
    expect(handoffs.find((handoff) => handoff.step === 'Implement')).toMatchObject({
      title: 'Implemented: 9 files, 1 recording',
      decision: null,
    });
  });

  test('moves on within a stage that has two steps of the agent’s', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Run the security-review agent', { flow: 'hardened-change' });

    await agents.of(work).handsOver({ title: 'Security review: 4 findings' });

    expect(await api.work(work.id)).toMatchObject({
      state: 'working',
      stage: 'Security review',
      step: 'Fix the findings',
    });
  });
});

test.describe('a step that is the human’s alone', () => {
  test('waits on the human with nothing handed over', async ({ works }) => {
    const work = await works.addAt('Merge');

    expect(work).toMatchObject({
      state: 'waiting',
      needsYou: true,
      stage: 'Merge',
      step: 'Merge',
      handoff: null,
    });
  });

  test('is completed by the human, which finishes work on its last step', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Merge');

    const finished = await api.approve(work.id);

    expect(finished).toMatchObject({ state: 'done', needsYou: false, stage: null, step: null });
  });
});

test.describe('how far the work has come', () => {
  test('each step of the flow says whether it is done, current or still to do', async ({
    works,
  }) => {
    const work = await works.addAt('Review the tests');

    expect(await works.steps(work)).toEqual({
      'Write the plan': 'done',
      'Approve the plan': 'done',
      'Write the tests first': 'done',
      'Review the tests': 'waiting',
      Implement: 'not-started',
      'Run the code-review agent': 'not-started',
      'Approve the code': 'not-started',
      Merge: 'not-started',
    });
  });

  test('a step the agent is on is working', async ({ works }) => {
    const work = await works.addAt('Implement');

    expect((await works.steps(work)).Implement).toBe('working');
  });

  test('every step of finished work is done', async ({ works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await works.finish(work);

    expect(Object.values(await works.steps(work))).toEqual(Array(8).fill('done'));
  });
});

test.describe('a flow of any shape', () => {
  test('a three-stage flow runs from its first step to done', async ({ api, works, agents }) => {
    const work = await works.add('Bump Node to 22', { flow: 'quick-fix' });
    const visited = [work.step];

    await agents.of(work).handsOver({ title: 'Fixed' });
    visited.push((await api.work(work.id)).step);
    await agents.of(work).handsOver({ title: 'Checks pass' });
    visited.push((await api.work(work.id)).step);
    visited.push((await api.approve(work.id)).step);
    const finished = await api.approve(work.id);

    expect(visited).toEqual(['Make the fix', 'Run the checks', 'Look it over', 'Merge']);
    expect(finished.state).toBe('done');
  });

  test('a seven-stage flow stops at each of its five gates and nowhere else', async ({
    api,
    works,
  }) => {
    const work = await works.add('Move signing secrets to envelope encryption', {
      flow: 'hardened-change',
    });

    const gates = await works.gatesUntilDone(work);

    expect((await api.work(work.id)).state).toBe('done');
    expect(gates).toEqual([
      'Approve the threat model',
      'Approve the design',
      'Review the tests',
      'Approve the security review',
      'Sign off and merge',
    ]);
  });
});

test.describe('finished work', () => {
  test('gives up its worktree and keeps its branch', async ({ works, project }) => {
    const work = await works.add('Rate-limit the events API per API key');

    const finished = await works.finish(work);

    expect(finished.worktree).toBeNull();
    expect(await project.worktrees()).toEqual([]);
    expect(await project.branches()).toContain(work.branch);
  });

  test('stays on the list of work', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await works.finish(work);

    expect((await api.listWork()).map((listed) => listed.state)).toEqual(['done']);
  });
});

test.describe('what an agent cannot do', () => {
  test('hand over while the human is deciding', async ({ works, agents }) => {
    const work = await works.addAt('Approve the plan');

    const handingOver = agents.of(work).handsOver({ title: 'A second plan' });

    await expect(handingOver).rejects.toMatchObject({ status: 409, code: 'not_working' });
  });

  test('hand over work that is finished', async ({ works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await works.finish(work);

    const handingOver = agents.of(work).handsOver({ title: 'One more thing' });

    await expect(handingOver).rejects.toMatchObject({ status: 409, code: 'not_working' });
  });
});

test.describe('the pull request of a piece of work', () => {
  test('is the one its agent links in a handoff', async ({ api, works, agents, project }) => {
    const work = await works.addAt('Write the tests first');
    await project.addPullRequest({
      number: 449,
      url: 'https://github.com/quietloop/switchyard/pull/449',
      title: 'Retry deliveries with backoff and jitter',
      headRefName: work.branch,
      isDraft: true,
      state: 'OPEN',
    });

    await agents.of(work).handsOver({
      title: 'Tests first: 9 tests in 2 files',
      links: [
        { label: 'draft pull request', url: 'https://github.com/quietloop/switchyard/pull/449' },
      ],
    });

    expect((await api.work(work.id)).pullRequest).toEqual({
      number: 449,
      url: 'https://github.com/quietloop/switchyard/pull/449',
      state: 'draft',
    });
  });

  test('is none until a handoff links one', async ({ works }) => {
    const work = await works.addAt('Approve the plan');

    expect(work.pullRequest).toBeNull();
  });
});
