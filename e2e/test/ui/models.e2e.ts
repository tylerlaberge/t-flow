import { expect, test } from '../../testers/fixtures.js';

// The Add work form has a list of models. Its first line stands for picking none, and says which
// model that comes to: the flow's, or else the default. Which model an agent runs with is shown on
// its row of the board, and in the work's Details with who asked for it.
//
// The puppet agents of these tests know Opus 5.6, Sonnet 5.6, Haiku 5.5 and Opus 5.5. Left to
// themselves they run with Opus 5.6.

test.describe('picking a model for new work', () => {
  test('the form lists every model by name, after the default, which is picked', async ({
    app,
  }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.models).toHaveText([
      'Default: Opus 5.6',
      'Opus 5.6',
      'Sonnet 5.6',
      'Haiku 5.5',
      'Opus 5.5',
    ]);
    await expect(app.addWork.pickedModel).toHaveText('Default: Opus 5.6');
  });

  test('the work runs with the model that was picked', async ({ app, works }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.model.selectOption('Haiku 5.5');
    await app.addWork.describe('Bump Node to 22');

    await expect(app.board.row('Bump Node to 22').model('Haiku 5.5')).toBeVisible();
    expect((await works.theOnly()).model).toMatchObject({
      asked: 'claude-haiku-5-5',
      askedBy: 'you',
    });
  });

  test('left alone, the form asks for no model', async ({ app, works }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.describe('Rate-limit the events API per API key');

    await expect(app.board.row('Rate-limit the events API per API key').row).toBeVisible();
    expect((await works.theOnly()).model).toMatchObject({ asked: null, askedBy: null });
  });

  test('a pick is for one piece of work: the form opens on the default the next time', async ({
    app,
  }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.model.selectOption('Haiku 5.5');
    await app.addWork.describe('Bump Node to 22');
    await expect(app.addWork.dialog).toBeHidden();

    await app.addWorkButton.click();

    await expect(app.addWork.pickedModel).toHaveText('Default: Opus 5.6');
  });
});

test.describe('picking a model, on a flow that names one', () => {
  test.use({ flows: 'models.yaml' });

  test('the first line is the flow’s model', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.flow('Chore').check();

    await expect(app.addWork.pickedModel).toHaveText('The flow’s: Haiku 5.5');
  });

  test('a model picked in its place is the one the work runs with', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.flow('Chore').check();

    await app.addWork.model.selectOption('Sonnet 5.6');
    await app.addWork.describe('Bump Node to 22');

    await expect(app.board.row('Bump Node to 22').model('Sonnet 5.6')).toBeVisible();
  });

  test('the first line is the default again when the flow is changed back', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.flow('Chore').check();

    await app.addWork.flow('Feature').check();

    await expect(app.addWork.pickedModel).toHaveText('Default: Opus 5.6');
  });

  test('a model picked by hand stays picked when the flow is changed', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.model.selectOption('Sonnet 5.6');

    await app.addWork.flow('Chore').check();

    await expect(app.addWork.pickedModel).toHaveText('Sonnet 5.6');
  });
});

test.describe('picking a model, when the settings name one', () => {
  test.use({ agentModel: 'claude-sonnet-5-6' });

  test('that one is the default', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.pickedModel).toHaveText('Default: Sonnet 5.6');
  });
});

test.describe('picking a model, when Claude Code did not say which there are', () => {
  test('there is only the default, unnamed, and work can still be started', async ({ app }) => {
    await app.page.route('**/api/models', (route) =>
      route.fulfill({ json: { default: null, models: [] } }),
    );
    await app.openBoard();
    await app.addWorkButton.click();

    await expect(app.addWork.models).toHaveText(['Default']);
    await app.addWork.describe('Rate-limit the events API per API key');

    await expect(app.board.row('Rate-limit the events API per API key').row).toBeVisible();
  });
});

test.describe('the model on the board', () => {
  test('each row names the one its agent runs with', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    await app.openBoard();

    await expect(
      app.board.row('Rate-limit the events API per API key').model('Opus 5.6'),
    ).toBeVisible();
    await expect(app.board.row('Bump Node to 22').model('Haiku 5.5')).toBeVisible();
  });

  test('follows the agent to another model, without a reload', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    const row = app.board.row('Rate-limit the events API per API key');
    await expect(row.model('Opus 5.6')).toBeVisible();

    await agents.of(work).runsWith('claude-sonnet-5-6');

    await expect(row.model('Sonnet 5.6')).toBeVisible();
    await expect(row.model('Opus 5.6')).toBeHidden();
  });

  test('a model that is not on the list goes by its id', async ({ app, works }) => {
    await works.add('Bump Node to 22', { model: 'claude-next-9' });

    await app.openBoard();

    await expect(app.board.row('Bump Node to 22').model('claude-next-9')).toBeVisible();
  });
});

test.describe('the model on the board, for queued work', () => {
  test.use({ agentLimit: 1 });

  test('is the one it will start with', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });
    await works.add('CSV export for the delivery log');

    await app.openBoard();

    await expect(app.board.row('Bump Node to 22').model('Haiku 5.5')).toBeVisible();
    await expect(app.board.row('CSV export for the delivery log').model('Opus 5.6')).toBeVisible();
  });
});

test.describe('the model in the work’s Details', () => {
  test('says when Claude Code picked it', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await app.openWork(work, 'details');

    await expect(app.work.fact('Model')).toHaveText('Opus 5.6 Claude Code’s default');
  });

  test('says when it was picked for the work', async ({ app, works }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    await app.openWork(work, 'details');

    await expect(app.work.fact('Model')).toHaveText('Haiku 5.5 picked for this work');
  });

  test('says when the agent runs with another than was asked for', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-opus-5-6' });
    await agents.of(work).runsWith('claude-sonnet-5-6');

    await app.openWork(work, 'details');

    await expect(app.work.fact('Model')).toHaveText('Sonnet 5.6 Opus 5.6 was asked for');
  });
});

test.describe('the model in the work’s Details, when the flow names one', () => {
  test.use({ flows: 'models.yaml' });

  test('says that it did', async ({ app, works }) => {
    const work = await works.add('Bump Node to 22', { flow: 'chore' });

    await app.openWork(work, 'details');

    await expect(app.work.fact('Model')).toHaveText('Haiku 5.5 named by the flow');
  });
});

test.describe('the model in the work’s Details, when the settings name one', () => {
  test.use({ agentModel: 'claude-sonnet-5-6' });

  test('says that they did', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await app.openWork(work, 'details');

    await expect(app.work.fact('Model')).toHaveText('Sonnet 5.6 named in settings.yaml');
  });
});

test.describe('the Flows view', () => {
  test.use({ flows: 'models.yaml' });

  test('says which model a flow names, and nothing of one for a flow that names none', async ({
    app,
  }) => {
    await app.openFlows();

    await expect(app.flows.flow('Chore')).toContainText('Runs with Haiku 5.5');
    await expect(app.flows.flow('Feature')).toBeVisible();
    await expect(app.flows.flow('Feature')).not.toContainText('Runs with');
  });
});
