import { expect, test } from '../../testers/fixtures.js';

// The Attachments tab gathers every file of a piece of work: what the human added, and what
// the agent attached as proof, such as a recording of the feature working. The picked file is
// shown large (a recording plays in place), over a list of them all.

test.describe('work with no attachments', () => {
  test('says what will appear here, and offers to add a file', async ({ app, works }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work, 'attachments');

    await expect(app.work.attachments.empty).toBeVisible();
    await expect(app.work.panel.getByRole('button', { name: 'Add a file' })).toBeVisible();
    await expect(app.work.tab('Attachments')).toHaveText('Attachments');
  });
});

test.describe('the files of a piece of work', () => {
  test('are listed oldest first, each with who added it and at which stage', async ({
    app,
    api,
    works,
    agents,
    samples,
  }) => {
    const sketch = await api.upload(samples.screenshot);
    const work = await api.addWork({
      description: 'Dead-letter queue: filter by endpoint and replay selected',
      attachments: [sketch.id],
    });
    await works.walkTo(work, 'Implement');
    await agents
      .of(work)
      .writes('recordings/dlq-replay-selected.webm', await samples.bytes(samples.recording));
    await agents.of(work).attaches('recordings/dlq-replay-selected.webm');

    await app.openWork(work, 'attachments');

    await expect(app.work.attachments.files).toHaveCount(2);
    await expect(app.work.attachments.file('degraded-badge-sketch.png')).toContainText('You');
    await expect(app.work.attachments.file('degraded-badge-sketch.png')).toContainText(
      'when adding the work',
    );
    await expect(app.work.attachments.file('dlq-replay-selected.webm')).toContainText('Agent');
    await expect(app.work.attachments.file('dlq-replay-selected.webm')).toContainText(
      'Develop · cycle 1',
    );
  });

  test('are counted on the tab', async ({ app, api, works, samples }) => {
    const work = await works.addAt('Implement');
    await api.attach(work.id, samples.screenshot);
    await api.attach(work.id, samples.log);

    await app.openWork(work);

    await expect(app.work.tab('Attachments')).toHaveText('Attachments 2');
  });

  test('can be narrowed to the agent’s or the human’s, each with its count', async ({
    app,
    api,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    await api.attach(work.id, samples.screenshot);
    await agents.of(work).writes('vitest.log', 'all green\n');
    await agents.of(work).attaches('vitest.log');
    await agents.of(work).writes('findings.md', '# Findings\n');
    await agents.of(work).attaches('findings.md');
    await app.openWork(work, 'attachments');
    await expect(app.work.attachments.filter('All')).toHaveText('All 3');
    await expect(app.work.attachments.filter('From you')).toHaveText('From you 1');

    await app.work.attachments.filter('From the agent').click();

    await expect(app.work.attachments.filter('From the agent')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(app.work.attachments.files).toContainText(['vitest.log', 'findings.md']);
    await expect(app.work.attachments.files).toHaveCount(2);
  });

  test('a file the agent attaches appears without a reload', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work, 'attachments');
    await expect(app.work.attachments.empty).toBeVisible();

    await agents.of(work).writes('vitest.log', 'all green\n');
    await agents.of(work).attaches('vitest.log', 'The replay tests, all passing.');

    await expect(app.work.attachments.file('vitest.log')).toBeVisible();
    await expect(app.work.tab('Attachments')).toHaveText('Attachments 1');
  });
});

test.describe('the picked file', () => {
  test('a recording plays in place, with its caption and who made it', async ({
    app,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    await agents
      .of(work)
      .writes('recordings/dlq-replay-selected.webm', await samples.bytes(samples.recording));
    const recording = await agents
      .of(work)
      .attaches(
        'recordings/dlq-replay-selected.webm',
        'Filters the queue to one endpoint, selects three dead letters and replays them.',
      );

    await app.openWork(work, 'attachments');

    await expect(app.work.attachments.player).toHaveAttribute('src', recording.url);
    await expect(app.work.attachments.player).toHaveAttribute('controls', '');
    await expect(app.work.attachments.picked).toContainText('dlq-replay-selected.webm');
    await expect(app.work.attachments.picked).toContainText('Agent');
    await expect(app.work.attachments.picked).toContainText('Develop · cycle 1');
    await expect(app.work.attachments.picked).toContainText(
      'Filters the queue to one endpoint, selects three dead letters and replays them.',
    );
  });

  test('a screenshot is shown as a picture', async ({ app, api, works, samples }) => {
    const work = await works.addAt('Implement');
    const screenshot = await api.attach(work.id, samples.screenshot);

    await app.openWork(work, 'attachments');

    await expect(app.work.attachments.image).toHaveAttribute('src', screenshot.url);
    await expect(app.work.attachments.image).toHaveAccessibleName('degraded-badge-sketch.png');
  });

  test('a text file is shown as its text', async ({ app, api, works, samples }) => {
    const work = await works.addAt('Implement');
    await api.attach(work.id, samples.log);

    await app.openWork(work, 'attachments');

    await expect(app.work.attachments.picked).toContainText('Tests  11 passed (11)');
  });

  test('the newest recording is picked to begin with, and picking another shows it', async ({
    app,
    api,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    await agents
      .of(work)
      .writes('recordings/dlq-replay-selected.webm', await samples.bytes(samples.recording));
    await agents.of(work).attaches('recordings/dlq-replay-selected.webm');
    await api.attach(work.id, samples.screenshot);
    await app.openWork(work, 'attachments');
    await expect(app.work.attachments.picked).toContainText('dlq-replay-selected.webm');

    await app.work.attachments.file('degraded-badge-sketch.png').getByRole('button').click();

    await expect(app.work.attachments.picked).toContainText('degraded-badge-sketch.png');
    await expect(app.work.attachments.image).toBeVisible();
  });

  test('can be downloaded under its own name', async ({ app, api, works, samples }) => {
    const work = await works.addAt('Implement');
    await api.attach(work.id, samples.log);
    await app.openWork(work, 'attachments');
    const downloading = app.page.waitForEvent('download');

    await app.work.attachments.download.click();

    expect((await downloading).suggestedFilename()).toBe('vitest-dlq.log');
  });
});

test.describe('adding a file', () => {
  test('uploads it as the human’s, at the stage the work is in', async ({
    app,
    api,
    works,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work, 'attachments');

    await app.work.attachments.fileInput.setInputFiles(samples.query);

    await expect(app.work.attachments.file('failure-streak-query.sql')).toContainText('You');
    await expect(app.work.attachments.file('failure-streak-query.sql')).toContainText(
      'Develop · cycle 1',
    );
    expect(await api.attachments(work.id)).toMatchObject([
      { name: 'failure-streak-query.sql', by: 'you' },
    ]);
  });
});
