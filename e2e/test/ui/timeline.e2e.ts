import { expect, test } from '../../testers/fixtures.js';

// The timeline draws a flow as it is configured: a column per stage, a node per step. A circle
// is a step of the agent's and a diamond a step of the human's, and the node's fill says its
// state. None of it depends on a stage's name or on how many stages there are. Since a test
// cannot read a shape, each node and each timeline is named in words, as a screen reader hears
// it, and the tests read those names.

test.describe('a timeline says where the work stands', () => {
  test('while the agent works', async ({ app, works }) => {
    const work = await works.addAt('Implement');

    await app.openBoard();

    await expect(app.board.row(work.title).timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 3 of 5, Develop. Agent working: Implement.',
    );
  });

  test('at a gate', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');

    await app.openBoard();

    await expect(app.board.row(work.title).timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 2 of 5, TDD. Waiting on you: Review the tests.',
    );
  });

  test('when the agent asks, fails or is paused', async ({ app, api, works, agents }) => {
    const asking = await works.addAt('Implement', { description: 'Asking' });
    await agents.of(asking).asks('Fix it here?', ['Yes', 'No']);
    const failed = await works.add('Failed');
    await agents.of(failed).fails('API error 529: overloaded.');
    const paused = await works.add('Paused');
    await api.pause(paused.id);

    await app.openBoard();

    await expect(app.board.row('Asking').timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 3 of 5, Develop. The agent is asking you a question: Implement.',
    );
    await expect(app.board.row('Failed').timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 1 of 5, Plan. Failed: Write the plan.',
    );
    await expect(app.board.row('Paused').timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 1 of 5, Plan. Paused by you: Write the plan.',
    );
  });

  test('when the work is done', async ({ app, works }) => {
    const done = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));
    await app.openBoard();

    await app.board.showDone.click();

    await expect(app.board.row(done.title).timeline.all).toHaveAccessibleName(
      'Quick fix flow: all 3 stages done.',
    );
  });

  test('and which cycle it is, from the second on', async ({ app, api, works }) => {
    const work = await works.addAt('Review the tests');
    await api.requestChanges(work.id, 'Replays must keep their key.');

    await app.openBoard();

    await expect(app.board.row(work.title).timeline.all).toHaveAccessibleName(
      'GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan.',
    );
  });
});

test.describe('a node for every step', () => {
  test('says the step, who does it and its state', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');

    await app.openBoard();

    const timeline = app.board.row(work.title).timeline;
    await expect(timeline.nodes).toHaveCount(8);
    await expect(timeline.node('Write the plan')).toHaveAccessibleName(
      /^Write the plan\. Agent\. Done/,
    );
    await expect(timeline.node('Approve the plan')).toHaveAccessibleName(
      /^Approve the plan\. You\. Approved/,
    );
    await expect(timeline.node('Write the tests first')).toHaveAccessibleName(
      /^Write the tests first\. Agent\. Done/,
    );
    await expect(timeline.node('Review the tests')).toHaveAccessibleName(
      /^Review the tests\. You\. Waiting on you/,
    );
    await expect(timeline.node('Implement')).toHaveAccessibleName('Implement. Agent. Not started.');
    await expect(timeline.node('Merge')).toHaveAccessibleName('Merge. You. Not started.');
  });

  test('says how long a finished step took, and how long the current one has run', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Review the tests');

    await app.openBoard();

    const timeline = app.board.row(work.title).timeline;
    await expect(timeline.node('Write the plan')).toHaveAccessibleName(/Done in \d+(s|m)/);
    await expect(timeline.node('Review the tests')).toHaveAccessibleName(/Waiting on you \d+(s|m)/);
  });

  test('a working step, an asking one, a failed one, a paused one', async ({
    app,
    api,
    works,
    agents,
  }) => {
    const asking = await works.addAt('Implement', { description: 'Asking' });
    await agents.of(asking).asks('Fix it here?', ['Yes', 'No']);
    const failed = await works.add('Failed');
    await agents.of(failed).fails('API error 529: overloaded.');
    const paused = await works.add('Paused');
    await api.pause(paused.id);
    await works.add('Working');

    await app.openBoard();

    await expect(app.board.row('Asking').timeline.node('Implement')).toHaveAccessibleName(
      /^Implement\. Agent\. Asking you a question/,
    );
    await expect(app.board.row('Failed').timeline.node('Write the plan')).toHaveAccessibleName(
      /^Write the plan\. Agent\. Failed/,
    );
    await expect(app.board.row('Paused').timeline.node('Write the plan')).toHaveAccessibleName(
      /^Write the plan\. Agent\. Paused/,
    );
    await expect(app.board.row('Working').timeline.node('Write the plan')).toHaveAccessibleName(
      /^Write the plan\. Agent\. Working/,
    );
  });

  test('follows the work as it moves, without a reload', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    const timeline = app.board.row(work.title).timeline;
    await expect(timeline.node('Write the plan')).toHaveAccessibleName(/Working/);

    await agents.of(work).handsOver({ title: 'Plan written' });

    await expect(timeline.node('Write the plan')).toHaveAccessibleName(/Done/);
    await expect(timeline.node('Approve the plan')).toHaveAccessibleName(/Waiting on you/);
  });
});

test.describe('a flow of any shape', () => {
  test('three stages draw as three, seven as seven', async ({ app, works }) => {
    await works.add('Bump Node to 22', { flow: 'quick-fix' });
    await works.add('Move signing secrets to envelope encryption', { flow: 'hardened-change' });

    await app.openBoard();

    const short = app.board.row('Bump Node to 22').timeline;
    const long = app.board.row('Move signing secrets to envelope encryption').timeline;
    await expect(short.all).toHaveAccessibleName(
      'Quick fix flow: stage 1 of 3, Fix. Agent working: Make the fix.',
    );
    await expect(short.nodes).toHaveCount(4);
    await expect(long.all).toHaveAccessibleName(
      'Hardened change flow: stage 1 of 7, Threat model. Agent working: Draft the threat model.',
    );
    await expect(long.nodes).toHaveCount(12);
  });

  test('a stage with two steps of the agent’s draws both', async ({ app, works }) => {
    const work = await works.addAt('Fix the findings', { flow: 'hardened-change' });

    await app.openBoard();

    const timeline = app.board.row(work.title).timeline;
    await expect(timeline.node('Run the security-review agent')).toHaveAccessibleName(
      /Agent\. Done/,
    );
    await expect(timeline.node('Fix the findings')).toHaveAccessibleName(/Agent\. Working/);
    await expect(timeline.node('Approve the security review')).toHaveAccessibleName(
      /You\. Not started/,
    );
  });

  test('the current stage is always named in full', async ({ app, works }) => {
    const work = await works.addAt('Run the load profile', { flow: 'hardened-change' });

    await app.openBoard();

    await expect(
      app.board.row(work.title).timeline.stageNames.filter({ hasText: 'Performance verification' }),
    ).toBeVisible();
  });

  test('fits the board at 1440 wide without making it scroll sideways', async ({ app, works }) => {
    await works.add('Move signing secrets to envelope encryption', { flow: 'hardened-change' });

    await app.openBoard();
    await expect(app.board.row('Move signing secrets to envelope encryption').row).toBeVisible();

    expect(await app.scrollsSideways()).toBe(false);
  });
});

test.describe('after changes were requested', () => {
  test('the timeline shows the new cycle, and marks where the work was sent back from and to', async ({
    app,
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the code');
    await api.requestChanges(work.id, 'Replays must keep their key.');

    await app.openBoard();

    const timeline = app.board.row(work.title).timeline;
    await expect(timeline.sentBack).toHaveAccessibleName(
      'Sent back from Approve the code to Plan, in cycle 1.',
    );
    await expect(timeline.node('Write the plan')).toHaveAccessibleName(/Working/);
    await expect(timeline.node('Approve the code')).toHaveAccessibleName(
      'Approve the code. You. Not started. Changes requested in cycle 1.',
    );
  });

  test('work that was never sent back has no such mark', async ({ app, works }) => {
    const work = await works.addAt('Approve the code');

    await app.openBoard();

    await expect(app.board.row(work.title).timeline.sentBack).toBeHidden();
  });
});

test.describe('the large timeline of a piece of work', () => {
  test('names every step under its node', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');

    await app.openWork(work);

    await expect(app.work.timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 2 of 5, TDD. Waiting on you: Review the tests.',
    );
    await expect(app.work.timeline.steps).toContainText([
      'Write the plan',
      'Approve the plan',
      'Write the tests first',
      'Review the tests',
      'Implement',
      'Run the code-review agent',
      'Approve the code',
      'Merge',
    ]);
    await expect(app.work.timeline.stageNames).toHaveText([
      'Plan',
      'TDD',
      'Develop',
      'Review',
      'Merge',
    ]);
  });

  test('a finished step is a link to that moment in the session', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).saysLines(60);
    await works.walkTo(work, 'Review the tests');
    await app.openWork(work);
    await expect(app.work.session.marker('Plan · Write the plan')).toBeAttached();
    await expect(app.work.session.marker('Plan · Write the plan')).not.toBeInViewport();

    await app.work.timeline.stepLink('Write the plan').click();

    await expect(app.work.session.marker('Plan · Write the plan')).toBeInViewport();
  });
});
