import { expect, test } from '../../testers/fixtures.js';

// The Add work form asks only for what the chosen flow starts from. A flow that starts from an
// issue gets no box to describe the work in, a flow that starts from a description gets no box
// for an issue, and a flow that takes either offers the choice between them.

test.use({ flows: 'sources.yaml' });

test.describe('a flow that starts from an issue', () => {
  test('asks for the issue, and offers no other way to say what the work is', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.flow('From an issue')).toBeChecked();
    await expect(app.addWork.issue).toBeVisible();
    await expect(app.addWork.description).toBeHidden();
    await expect(app.addWork.sources).toBeHidden();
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

test.describe('a flow that starts from a description', () => {
  test('asks for the description alone', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.flow('One-off task').check();

    await expect(app.addWork.description).toBeVisible();
    await expect(app.addWork.issue).toBeHidden();
    await expect(app.addWork.sources).toBeHidden();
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

test.describe('a flow that takes either', () => {
  test('offers both ways to say what the work is', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.flow('Anything').check();

    await expect(app.addWork.source('GitHub issue')).toBeVisible();
    await expect(app.addWork.source('Describe it')).toBeVisible();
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
  test('says what each flow starts from', async ({ app }) => {
    await app.openFlows();

    await expect(app.flows.flow('From an issue')).toContainText('Starts from a GitHub issue');
    await expect(app.flows.flow('One-off task')).toContainText('Starts from a description');
    await expect(app.flows.flow('Anything')).toContainText(
      'Starts from a GitHub issue or a description',
    );
  });
});
