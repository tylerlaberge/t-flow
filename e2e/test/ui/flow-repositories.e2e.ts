import { expect, test } from '../../testers/fixtures.js';
import { BUG_FIX } from '../../testers/flow/written-flows.js';

// A flow may name the repositories it is for. The Flows view shows all of your flows and says which
// are for some repositories alone. Wherever a flow is picked, only those for the repository in
// question are there: work cannot be put on a flow that is not for it.
//
// In `for-repositories.yaml` one flow is for `ledger`, one for `quietloop/switchyard`, and one names
// none. The repository of the tests is `quietloop/switchyard`.

test.use({ flows: 'for-repositories.yaml' });

test.describe('the Flows view', () => {
  test('shows every flow, and which repositories it is for when it names any', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.names).toHaveText(['Close the month', 'Quick fix', 'Chore']);
    await expect(app.flows.flow('Close the month')).toContainText('Only for ledger');
    await expect(app.flows.flow('Quick fix')).toContainText('Only for quietloop/switchyard');
    await expect(app.flows.flow('Chore')).not.toContainText('Only for');
  });

  test('says when T-Flow knows no repository of a name, which may be misspelled or still to come', async ({
    app,
  }) => {
    await app.openFlows();

    const unknown = 'T-Flow has not been opened in a repository of this name yet';
    await expect(app.flows.flow('Close the month')).toContainText(unknown);
    await expect(app.flows.flow('Quick fix')).toBeVisible();
    await expect(app.flows.flow('Quick fix')).not.toContainText(unknown);
  });
});

test.describe('the Add work form', () => {
  test('offers the flows for the repository, with the first of them picked if the default is not', async ({
    app,
  }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.flows).toHaveCount(2);
    await expect(app.addWork.flow('Quick fix')).toBeChecked();
    await expect(app.addWork.flow('Chore')).toBeVisible();
  });

  test('offers others when you pick another repository, and work follows the one shown', async ({
    app,
    ledger,
  }) => {
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();
    await expect(app.addWork.flow('Quick fix')).toBeChecked();

    await app.addWork.repository.selectOption('quietloop/ledger');

    await expect(app.addWork.flow('Quick fix')).toBeHidden();
    await expect(app.addWork.flow('Close the month')).toBeChecked();
    await app.addWork.describe('Close November');
    await expect(app.board.row('Close November').row).toContainText('Close the month');
    expect(await ledger.project.worktrees()).toHaveLength(1);
  });

  test('says so when no flow is for the repository you pick, and starts nothing', async ({
    app,
    project,
    ledger: _,
  }) => {
    const [, ofSwitchyard = ''] = (await project.readFlows()).split(/(?= {2}quick-fix:)/);
    await project.writeFlows(`flows:\n${ofSwitchyard.split('  chore:')[0]}`);
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();

    await app.addWork.repository.selectOption('quietloop/ledger');

    await expect(app.addWork.dialog).toContainText('No flow is for quietloop/ledger yet.');
    await expect(app.addWork.start).toBeDisabled();
  });
});

test.describe('the empty board', () => {
  test('draws the flow that work here would follow', async ({ app }) => {
    await app.openBoard();

    await expect(app.board.defaultFlow).toContainText('Quick fix');
  });

  test('says that no flow is for this repository, and offers to add one, as when there is none at all', async ({
    app,
    project,
  }) => {
    await project.writeFlows((await project.readFlows()).split('  quick-fix:')[0] ?? '');

    await app.openBoard();

    await expect(
      app.page.getByRole('heading', { name: 'No flow for quietloop/switchyard yet.' }),
    ).toBeVisible();
    await expect(app.board.emptyAddFlow).toBeVisible();
    await expect(app.addWorkButton).toBeDisabled();
    await expect(app.addWorkButton).toHaveAccessibleDescription('Add a flow first');
  });
});

test.describe('a flow that Claude wrote for one repository', () => {
  test('says so before it is added', async ({ app, flowWriter }) => {
    await flowWriter.writes(
      BUG_FIX.replace('    input:', '    repositories: [quietloop/switchyard]\n    input:'),
    );
    await app.openFlows();
    await app.flows.addFlow.click();

    await app.addFlow.describe('A bug fix, only for this repository.');

    await expect(app.addFlow.draft).toContainText('Only for quietloop/switchyard');
  });
});
