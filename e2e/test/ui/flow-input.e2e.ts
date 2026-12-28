import { expect, test } from '../../testers/fixtures.js';

// The Add work form asks for what the chosen flow takes, and nothing else. Pick a flow that
// takes a GitHub issue and there is a box for the issue; pick one that takes a description and
// there is a box to describe the work in. There is no other choice to make between the two.

test.use({ flows: 'inputs.yaml' });

test.describe('a flow that takes a GitHub issue', () => {
  test('asks for the issue, and has no box to describe the work in', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.flow('From an issue')).toBeChecked();
    await expect(app.addWork.issue).toBeVisible();
    await expect(app.addWork.issue).toBeFocused();
    await expect(app.addWork.description).toBeHidden();
  });

  test('starts the work from the issue', async ({ app, works }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.issue.fill('412');
    await expect(app.addWork.preview).toBeVisible();

    await app.addWork.start.click();

    await expect(app.board.row('Rate-limit the events API per API key').row).toBeVisible();
    expect((await works.theOnly()).source).toMatchObject({ kind: 'issue', number: 412 });
  });
});

test.describe('a flow that takes a description', () => {
  test('asks for the description, and has no box for an issue', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.flow('One-off task').check();

    await expect(app.addWork.description).toBeVisible();
    await expect(app.addWork.issue).toBeHidden();
  });

  test('starts the work as described, on that flow', async ({ app, works }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.flow('One-off task').check();
    await app.addWork.description.fill('Bump Node to 22');

    await app.addWork.start.click();

    await expect(app.board.row('Bump Node to 22').row).toContainText('One-off task');
    expect((await works.theOnly()).source).toEqual({ kind: 'described' });
  });
});

test.describe('a flow that names no input', () => {
  test('asks for a description', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.flow('Chore').check();

    await expect(app.addWork.description).toBeVisible();
    await expect(app.addWork.issue).toBeHidden();
  });
});

test.describe('the form', () => {
  test('has no tabs to pick between an issue and a description: the flow decides', async ({
    app,
  }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.dialog.getByRole('button', { name: 'Describe it' })).toHaveCount(0);
    await expect(app.addWork.dialog.getByRole('button', { name: 'GitHub issue' })).toHaveCount(0);
  });

  test('says what each flow takes, where the flow is picked', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.flow('From an issue')).toContainText('takes a GitHub issue');
    await expect(app.addWork.flow('One-off task')).toContainText('takes a description');
  });
});

test.describe('changing the flow in the form', () => {
  test('keeps what was typed, for when its flow is picked again', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.flow('One-off task').check();
    await app.addWork.description.fill('Bump Node to 22');

    await app.addWork.flow('From an issue').check();
    await app.addWork.flow('One-off task').check();

    await expect(app.addWork.description).toHaveValue('Bump Node to 22');
  });

  test('Start work goes by the box in view, not by one filled in before', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.flow('One-off task').check();
    await app.addWork.description.fill('Bump Node to 22');
    await expect(app.addWork.start).toBeEnabled();

    await app.addWork.flow('From an issue').check();

    await expect(app.addWork.start).toBeDisabled();
  });
});

test.describe('the Flows view', () => {
  test('says what each flow takes', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.flow('From an issue')).toContainText('Takes a GitHub issue');
    await expect(app.flows.flow('One-off task')).toContainText('Takes a description');
    await expect(app.flows.flow('Chore')).toContainText('Takes a description');
  });
});
