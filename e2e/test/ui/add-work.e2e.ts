import { expect, test } from '../../testers/fixtures.js';

// "Add work" opens a form: paste a GitHub issue's link or number, or describe the work in
// words; pick a flow; attach files; start. Starting puts a new row on the board with its agent
// starting up.

test.describe('opening the form', () => {
  test('from the Add work button', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.dialog).toBeVisible();
    await expect(app.addWork.issue).toBeFocused();
  });

  test('with the A key', async ({ app }) => {
    await app.openBoard();

    await app.page.keyboard.press('a');

    await expect(app.addWork.dialog).toBeVisible();
  });

  test('Cancel, Close and Escape each shut it and add nothing', async ({ app, api }) => {
    await app.openBoard();

    await app.addWorkButton.click();
    await app.addWork.cancel.click();
    await expect(app.addWork.dialog).toBeHidden();
    await app.addWorkButton.click();
    await app.addWork.close.click();
    await expect(app.addWork.dialog).toBeHidden();
    await app.addWorkButton.click();
    await app.page.keyboard.press('Escape');
    await expect(app.addWork.dialog).toBeHidden();

    expect(await api.listWork()).toEqual([]);
  });

  test('Start work is off until there is something to start', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await expect(app.addWork.start).toBeDisabled();

    await app.addWork.source('Describe it').click();
    await app.addWork.description.fill('Bump Node to 22 and fix the Docker build');

    await expect(app.addWork.start).toBeEnabled();
  });
});

test.describe('describing the work', () => {
  test('adds a row to the board, with its agent on the first step', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.describe(
      'Bump Node to 22 and fix the Docker build\n\nThe image still installs Node 20.',
    );

    await expect(app.addWork.dialog).toBeHidden();
    const row = app.board.rowIn('In flight', 'Bump Node to 22 and fix the Docker build');
    await expect(row.turn('Agent')).toBeVisible();
    await expect(row.row).toContainText('described');
    await expect(row.row).toContainText('Write the plan');
  });

  test('says that the first line becomes the title', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.source('Describe it').click();

    await expect(app.addWork.dialog).toContainText('The first line becomes its title.');
  });

  test('Command and Enter start the work from the keyboard', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.source('Describe it').click();
    await app.addWork.description.fill('Bump Node to 22 and fix the Docker build');

    await app.addWork.description.press('ControlOrMeta+Enter');

    await expect(app.board.row('Bump Node to 22 and fix the Docker build').row).toBeVisible();
  });

  test('passes on what is added for the agent', async ({ app, works, agents }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.source('Describe it').click();
    await app.addWork.description.fill('Bump Node to 22 and fix the Docker build');
    await app.addWork.note.fill('Keep the Alpine base image.');

    await app.addWork.start.click();

    await expect(app.board.row('Bump Node to 22 and fix the Docker build').row).toBeVisible();
    const work = await works.theOnly();
    expect(await agents.of(work).lastTold()).toContain('Keep the Alpine base image.');
  });
});

test.describe('starting from a GitHub issue', () => {
  test('a number is fetched and previewed before anything is added', async ({ app, api }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('451');

    const preview = app.addWork.preview;
    await expect(preview.getByRole('heading').first()).toHaveText(
      'Endpoint health: mark an endpoint degraded after 5 consecutive failures',
    );
    await expect(preview).toContainText('quietloop/switchyard#451');
    await expect(preview.getByText('Open', { exact: true })).toBeVisible();
    await expect(preview).toContainText('area:delivery');
    await expect(preview).toContainText('3 comments');
    await expect(preview).toContainText('After 5 consecutive failures');
    await expect(preview.getByRole('link', { name: 'Open on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/quietloop/switchyard/issues/451',
    );
    expect(await api.listWork()).toEqual([]);
  });

  test('the issue’s body is drawn from its markdown', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('451');

    await expect(app.addWork.preview.getByRole('heading', { name: 'Wanted' })).toBeVisible();
    await expect(app.addWork.preview.getByRole('listitem')).toHaveCount(3);
  });

  test('a link works as well as a number', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('https://github.com/quietloop/switchyard/issues/412');

    await expect(app.addWork.preview.getByRole('heading').first()).toHaveText(
      'Rate-limit the events API per API key',
    );
  });

  test('starting adds a row that carries the issue’s number', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.issue.fill('412');
    await expect(app.addWork.preview).toBeVisible();

    await app.addWork.start.click();

    const row = app.board.rowIn('In flight', 'Rate-limit the events API per API key');
    await expect(row.row).toContainText('#412');
  });

  test('an issue that does not exist says so, and cannot be started', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('9999');

    await expect(app.addWork.issueProblem).toHaveText('No issue #9999 in quietloop/switchyard.');
    await expect(app.addWork.start).toBeDisabled();
  });

  test('a closed issue is previewed as closed, and can still be started', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('377');

    await expect(app.addWork.preview.getByText('Closed', { exact: true })).toBeVisible();
    await expect(app.addWork.start).toBeEnabled();
  });
});

test.describe('an issue, with GitHub signed out', () => {
  test.use({ github: 'signed-out' });

  test('says how to sign in, and offers describing the work', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('412');

    await expect(app.addWork.issueProblem).toContainText('gh auth login');
    await expect(app.addWork.start).toBeDisabled();
    await expect(app.addWork.source('Describe it')).toBeEnabled();
  });
});

test.describe('picking a flow', () => {
  test('every configured flow is offered with its shape, and the default is chosen', async ({
    app,
  }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await expect(app.addWork.flows).toHaveCount(3);
    await expect(app.addWork.flow('GitHub issue')).toBeChecked();
    await expect(app.addWork.dialog).toContainText('5 stages · 4 gates');
    await expect(app.addWork.dialog).toContainText('3 stages · 2 gates');
    await expect(app.addWork.dialog).toContainText('7 stages · 5 gates');
  });

  test('the work follows the flow that was picked', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.source('Describe it').click();
    await app.addWork.description.fill('Bump Node to 22');

    await app.addWork.flow('Quick fix').check();
    await app.addWork.start.click();

    const row = app.board.row('Bump Node to 22');
    await expect(row.row).toContainText('Quick fix');
    await expect(row.row).toContainText('Make the fix');
  });
});

test.describe('a repository with one flow', () => {
  test.use({ flows: null });

  test('offers no choice of flow', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.flows).toHaveCount(0);
    await expect(app.addWork.dialog).toContainText('Follows the GitHub issue flow');
  });
});

test.describe('attaching files', () => {
  test('files are listed with their size, and can be taken off before starting', async ({
    app,
    samples,
  }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.fileInput.setInputFiles([samples.screenshot, samples.query]);
    await expect(app.addWork.files).toContainText([
      'degraded-badge-sketch.png',
      'failure-streak-query.sql',
    ]);
    await app.addWork.removeFile('failure-streak-query.sql').click();

    await expect(app.addWork.files).toHaveText([/degraded-badge-sketch\.png\s*70 B/]);
  });

  test('the files that are left go with the work', async ({ app, works, samples }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.source('Describe it').click();
    await app.addWork.description.fill('Mark an endpoint degraded after 5 failures');
    await app.addWork.fileInput.setInputFiles([samples.screenshot]);
    await expect(app.addWork.files).toHaveCount(1);

    await app.addWork.start.click();

    await expect(app.board.row('Mark an endpoint degraded after 5 failures').row).toBeVisible();
    expect((await works.theOnly()).attachments).toBe(1);
  });
});

test.describe('the branch', () => {
  test('is shown before the work starts, named for the issue', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.issue.fill('412');

    await expect(app.addWork.branch).toHaveValue('tf/412-rate-limit-the-events-api-per-api-key');
    await expect(app.addWork.dialog).toContainText('from main, in a worktree of its own');
  });

  test('can be renamed', async ({ app, works }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.issue.fill('412');
    await expect(app.addWork.preview).toBeVisible();

    await app.addWork.branch.fill('feature/rate-limit');
    await app.addWork.start.click();

    await expect(app.board.row('Rate-limit the events API per API key').row).toBeVisible();
    expect((await works.theOnly()).branch).toBe('feature/rate-limit');
  });

  test('a name that is taken is refused in the form, which stays open', async ({
    app,
    project,
  }) => {
    await project.git('branch', 'feature/rate-limit');
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.issue.fill('412');
    await expect(app.addWork.preview).toBeVisible();
    await app.addWork.branch.fill('feature/rate-limit');

    await app.addWork.start.click();

    await expect(app.addWork.dialog).toContainText(
      'A branch named feature/rate-limit exists already.',
    );
    await expect(app.addWork.dialog).toBeVisible();
  });
});

test.describe('when it starts', () => {
  test('with an agent free, the form says the work starts now', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.whenItStarts).toHaveText(
      '0 of 4 agents are running. This starts now.',
    );
  });
});

test.describe('when every agent is busy', () => {
  test.use({ agentLimit: 1 });

  test('the form says the work will queue, and where', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.whenItStarts).toHaveText(
      '1 of 1 agents are running. This starts as #1 in the queue, when one is free.',
    );
  });

  test('the new row is queued', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.describe('Bump Node to 22');

    await expect(app.board.row('Bump Node to 22').turn('Queued')).toBeVisible();
  });
});
