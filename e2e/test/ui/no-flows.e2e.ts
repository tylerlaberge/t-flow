import { expect, test } from '../../testers/fixtures.js';
import { BUG_FIX } from '../../testers/flow/written-flows.js';

// A repository starts with no flows, and T-Flow brings none. Until the developer adds one, the
// app says so wherever a flow would be, says what a flow is, and offers the form that adds one.

test.use({ flows: null });

const A_BUG_FIX =
  'A bug fix. The agent reproduces the bug in a failing test, then fixes it. I look the fix over.';

test.describe('the board of a repository with no flows yet', () => {
  test('says that there are none, what a flow is, and offers to add one', async ({ app }) => {
    await app.openBoard();

    await expect(app.board.noFlowsHeading).toBeVisible();
    await expect(app.page.getByRole('main')).toContainText(
      'A flow is the stages a piece of work goes through, and the gates where it waits for you. Describe one, and Claude writes it.',
    );
    await expect(app.board.emptyAddFlow).toBeVisible();
  });

  test('does not say how to begin work yet: there is no flow to draw', async ({ app }) => {
    await app.openBoard();
    await expect(app.board.noFlowsHeading).toBeVisible();

    await expect(app.board.emptyHeading).toBeHidden();
    await expect(app.board.defaultFlow).toBeHidden();
  });

  test('still shows the checks made at start-up', async ({ app }) => {
    await app.openBoard();

    await expect(app.board.startupChecks).toHaveText([
      'puppet agents, driven by tests',
      'gh signed in',
      'git worktrees ready',
      'up to 4 agents at once',
    ]);
  });

  test('Add work is off, by its button and by its key, and says that a flow comes first', async ({
    app,
  }) => {
    await app.openBoard();
    await expect(app.board.noFlowsHeading).toBeVisible();

    await expect(app.addWorkButton).toBeDisabled();
    await expect(app.addWorkButton).toHaveAccessibleDescription('Add a flow first');
    await app.page.keyboard.press('a');
    await expect(app.addWork.dialog).toBeHidden();
  });

  test('its button opens the Add a flow form', async ({ app }) => {
    await app.openBoard();

    await app.board.emptyAddFlow.click();

    await expect(app.addFlow.dialog).toBeVisible();
    await expect(app.addFlow.description).toBeFocused();
  });

  test('once a flow is added, says how to begin, with that flow drawn as the default', async ({
    app,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);
    await app.openBoard();
    await app.board.emptyAddFlow.click();
    await app.addFlow.describe(A_BUG_FIX);

    await app.addFlow.add.click();

    await expect(app.addFlow.dialog).toBeHidden();
    await expect(app.board.noFlowsHeading).toBeHidden();
    await expect(app.board.emptyHeading).toBeVisible();
    await expect(app.board.defaultFlow).toContainText('Bug fix');
    await expect(app.board.defaultFlow).toContainText('2 stages · 1 gate');
    await expect(app.addWorkButton).toBeEnabled();
  });

  test('a flows file written by hand shows without a reload', async ({ app, project }) => {
    await app.openBoard();
    await expect(app.board.noFlowsHeading).toBeVisible();

    await project.useFlows('one-flow.yaml');

    await expect(app.board.emptyHeading).toBeVisible();
    await expect(app.board.noFlowsHeading).toBeHidden();
  });
});

test.describe('the Flows view of a repository with no flows yet', () => {
  test('says that there are none, and that describing one adds it', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.heading).toBeVisible();
    await expect(app.flows.noFlowsHeading).toBeVisible();
    await expect(app.page.getByRole('main')).toContainText('Describe one, and Claude writes it.');
    await expect(app.flows.addFlow).toBeVisible();
  });

  test('names the flows file, and says when it is written', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.file).toContainText('.t-flow/flows.yaml');
    await expect(app.flows.file).toContainText('no flows');
    await expect(app.page.getByRole('main')).toContainText(
      'T-Flow writes this file when you add the first flow. You can also write it yourself.',
    );
  });

  test('shows the first flow as soon as it is added', async ({ app, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.describe(A_BUG_FIX);

    await app.addFlow.add.click();

    await expect(app.flows.names).toHaveText(['Bug fix']);
    await expect(app.flows.flow('Bug fix')).toContainText('Default');
    await expect(app.flows.file).toContainText('1 flow');
    await expect(app.flows.noFlowsHeading).toBeHidden();
  });
});
