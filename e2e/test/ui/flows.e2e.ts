import { expect, test } from '../../testers/fixtures.js';

// The Flows view shows what `.t-flow/flows.yaml` configures, read only: each flow drawn as a
// timeline, then a table of its steps with who does each, what the agent is told, and where a
// request for changes returns. To change a flow the developer edits the file.

test.describe('the Flows view', () => {
  test('is reached from the top bar', async ({ app }) => {
    await app.openBoard();

    await app.viewLink('Flows').click();

    await expect(app.page).toHaveURL(/\/flows$/);
    await expect(app.flows.heading).toBeVisible();
    await expect(app.viewLink('Flows')).toHaveAttribute('aria-current', 'page');
    await expect(app.page).toHaveTitle('Flows — T-Flow');
  });

  test('lists every configured flow, in the order of the file, and marks the default', async ({
    app,
  }) => {
    await app.openFlows();

    await expect(app.flows.names).toHaveText(['GitHub issue', 'Quick fix', 'Hardened change']);
    await expect(app.flows.flow('GitHub issue')).toContainText('Default');
    await expect(app.flows.flow('Quick fix')).not.toContainText('Default');
  });

  test('sums up each flow’s shape and says what it is for', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.flow('GitHub issue')).toContainText('5 stages · 8 steps · 4 gates');
    await expect(app.flows.flow('Quick fix')).toContainText('3 stages · 4 steps · 2 gates');
    await expect(app.flows.flow('Hardened change')).toContainText('7 stages · 12 steps · 5 gates');
    await expect(app.flows.flow('Quick fix')).toContainText(
      'For a small, obvious change: no plan, no tests first. One look before it merges.',
    );
  });

  test('says how much work is on each flow now', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.add('Bump Node to 22', { flow: 'quick-fix' });

    await app.openFlows();

    await expect(app.flows.flow('GitHub issue')).toContainText('2 on the board now');
    await expect(app.flows.flow('Quick fix')).toContainText('1 on the board now');
    await expect(app.flows.flow('Hardened change')).toContainText('none on the board now');
  });
});

test.describe('a flow, drawn', () => {
  test('as a timeline of its stages and steps, with who does each', async ({ app }) => {
    await app.openFlows();

    const timeline = app.flows.timeline('GitHub issue');
    await expect(timeline.all).toHaveAccessibleName('GitHub issue flow: 5 stages.');
    await expect(timeline.stageNames).toHaveText(['Plan', 'TDD', 'Develop', 'Review', 'Merge']);
    await expect(timeline.nodes).toHaveCount(8);
    await expect(timeline.node('Write the plan')).toHaveAccessibleName('Write the plan. Agent.');
    await expect(timeline.node('Approve the plan')).toHaveAccessibleName('Approve the plan. You.');
  });

  test('with a legend for the two shapes', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.flow('GitHub issue')).toContainText('a step the Agent does');
    await expect(app.flows.flow('GitHub issue')).toContainText('a step you do: a gate');
  });

  test('a seven-stage flow is drawn whole', async ({ app }) => {
    await app.openFlows();

    const timeline = app.flows.timeline('Hardened change');
    await expect(timeline.nodes).toHaveCount(12);
    await expect(timeline.stageNames).toContainText(['Threat model', 'Design', 'Tests first']);
    expect(await app.scrollsSideways()).toBe(false);
  });
});

test.describe('a flow, tabled', () => {
  test('has a row for each step: its stage, who does it, and what the agent is told', async ({
    app,
  }) => {
    await app.openFlows();

    const flow = app.flows.flow('GitHub issue');
    await expect(flow.getByRole('columnheader')).toHaveText([
      'Stage',
      'Who',
      'Step',
      'What the agent is told, or what you judge',
      'If you request changes',
    ]);
    const step = app.flows.step('GitHub issue', 'Write the tests first');
    await expect(step).toContainText('Agent');
    await expect(step).toContainText('Use the tdd skill, first half.');
    await expect(step).toContainText('no gate');
  });

  test('a gate’s row says what the human judges and where changes return', async ({ app }) => {
    await app.openFlows();

    const gate = app.flows.step('GitHub issue', 'Review the tests');
    await expect(gate).toContainText('You');
    await expect(gate).toContainText('You judge the tests: the commit, its files and its diff.');
    await expect(gate).toContainText('back to Plan');
  });

  test('a step that never goes back says so', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.step('GitHub issue', 'You merge the pull request')).toContainText(
      'cannot go back',
    );
  });

  test('a gate with a stage of its own names it', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.step('Hardened change', 'Approve the security review')).toContainText(
      'back to Implement',
    );
    await expect(app.flows.step('Hardened change', 'Approve the threat model')).toContainText(
      'back to Threat model',
    );
  });

  test('sums up where changes return, in a line', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.flow('GitHub issue')).toContainText(
      'Changes requested at any gate go back to Plan',
    );
    await expect(app.flows.flow('Quick fix')).toContainText(
      'Changes requested at any gate go back to Fix',
    );
  });
});

test.describe('the flows file', () => {
  test('is named, with how to change a flow', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.file).toContainText('.t-flow/flows.yaml');
    await expect(app.flows.file).toContainText('3 flows');
    await expect(app.page.getByRole('main')).toContainText(
      'Edit this file to change a flow. T-Flow reads it again when you save. Work already on the board keeps the flow it started with.',
    );
  });

  test('Copy path copies where it is on disk', async ({ app, project }) => {
    await app.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await app.openFlows();

    await app.flows.copyPath.click();

    await expect.poll(() => app.clipboard()).toBe(project.path('.t-flow/flows.yaml'));
  });

  test('a saved change shows without a reload', async ({ app, project }) => {
    await app.openFlows();
    await expect(app.flows.names).toHaveCount(3);
    const renamed = (await project.read('.t-flow/flows.yaml')).replace(
      'name: Quick fix',
      'name: Small fix',
    );

    await project.writeFlows(renamed);

    await expect(app.flows.names).toHaveText(['GitHub issue', 'Small fix', 'Hardened change']);
  });

  test('a saved file that is not valid is told, and the last valid flows stay', async ({
    app,
    project,
  }) => {
    await app.openFlows();
    await expect(app.flows.names).toHaveCount(3);

    await project.writeFlows('flows:\n  broken:\n    name: Broken\n    stages: []\n');

    await expect(app.flows.problem).toContainText('.t-flow/flows.yaml is not valid');
    await expect(app.flows.problem).toContainText('flows.broken.stages');
    await expect(app.flows.problem).toContainText(
      'T-Flow keeps using the flows below until it is fixed.',
    );
    await expect(app.flows.names).toHaveText(['GitHub issue', 'Quick fix', 'Hardened change']);
  });
});
