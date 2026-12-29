import { expect, test } from '../../testers/fixtures.js';

// The board is the app's home: every piece of work as a row, in three sections. "Needs you" is
// what waits on the human, oldest wait first. "In flight" is what the agents have, in the order
// it was added. "Done today" is folded away. A row moves only when the turn changes hands.

test.describe('the frame around the board', () => {
  test('carries the wordmark, the repository and the two views', async ({ app }) => {
    await app.openBoard();

    await expect(app.wordmark).toContainText('T-FLOW');
    await expect(app.wordmark).toContainText('1000');
    await expect(app.repository).toHaveText('quietloop/switchyard');
    await expect(app.viewLink('Board')).toHaveAttribute('aria-current', 'page');
    await expect(app.viewLink('Flows')).toBeVisible();
  });

  test('the status bar says the app is linked to its server', async ({ app, server }) => {
    await app.openBoard();

    await expect(app.statusBar).toContainText(`LINKED ${new URL(server.url).host}`);
    await expect(app.statusBar).toContainText('T-FLOW 1000');
  });

  test('the meter counts the agents that run against the limit', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    await app.openBoard();

    await expect(app.agentsMeter).toHaveText('2/4');
  });
});

test.describe('a first run, before any work', () => {
  test('says how to begin', async ({ app }) => {
    await app.openBoard();

    await expect(app.board.emptyHeading).toBeVisible();
    await expect(app.board.emptyAddWork).toBeVisible();
    await expect(app.board.seeYourFlows).toHaveAttribute('href', '/flows');
  });

  test('draws the default flow, with its shape in a line', async ({ app }) => {
    await app.openBoard();

    await expect(app.board.defaultFlow).toContainText('GitHub issue');
    await expect(app.board.defaultFlow).toContainText('5 stages · 4 gates');
    await expect(app.board.defaultFlow).toContainText('Flows live in ~/.t-flow/flows.yaml');
  });

  test('shows the checks made at start-up', async ({ app }) => {
    await app.openBoard();

    await expect(app.board.startupChecks).toHaveText([
      'puppet agents, driven by tests',
      'git worktrees ready',
      'up to 4 agents at once',
    ]);
  });

  test('gives way to the board once there is work', async ({ app, works }) => {
    await app.openBoard();

    await works.add('Rate-limit the events API per API key');

    await expect(app.board.row('Rate-limit the events API per API key').row).toBeVisible();
    await expect(app.board.emptyHeading).toBeHidden();
  });
});

test.describe('work the agent has', () => {
  test('is in flight, and its row says the agent has it and which step it is on', async ({
    app,
    works,
  }) => {
    await works.add('Rate-limit the events API per API key');

    await app.openBoard();

    const row = app.board.rowIn('In flight', 'Rate-limit the events API per API key');
    await expect(row.stateMark('Agent working')).toBeVisible();
    await expect(row.turn('Agent')).toBeVisible();
    await expect(row.row).toContainText('Write the plan');
    await expect(row.row).toContainText('in step');
  });

  test.describe('beside work that came from an issue', () => {
    test.use({ defaultFlowTakes: 'link' });

    test('its row says which issue the work came from, if it did, and which flow it follows', async ({
      app,
      api,
      works,
      agents,
    }) => {
      const work = await api.addWork({
        link: 'https://github.com/quietloop/switchyard/issues/412',
      });
      await agents.of(work).names('Rate-limit the events API per API key');
      await works.add('Bump Node to 22', { flow: 'quick-fix' });

      await app.openBoard();

      await expect(app.board.row('Rate-limit the events API per API key').row).toContainText(
        '#412',
      );
      await expect(app.board.row('Rate-limit the events API per API key').row).toContainText(
        'GitHub issue',
      );
      await expect(app.board.row('Bump Node to 22').row).toContainText('Quick fix');
      await expect(app.board.row('Bump Node to 22').row).not.toContainText('described');
    });
  });

  test('its row follows what the agent is doing, as it happens', async ({ app, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    await app.openBoard();
    const row = app.board.row('Dead-letter queue: filter by endpoint and replay selected');

    await agents
      .of(work)
      .starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq/replay.service.test.ts' });

    await expect(row.row).toContainText('Bash pnpm vitest run src/dlq/replay.service.test.ts');
  });

  test('can be paused or messaged from its row', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');

    await app.openBoard();

    const row = app.board.row('Rate-limit the events API per API key');
    await expect(row.action('Pause the agent')).toBeVisible();
    await expect(row.action('Message the agent')).toBeVisible();
  });

  test('In flight keeps the order the work was added in', async ({ app, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.add('Bump Node to 22');
    await app.openBoard();

    await agents.of(first).says('Still planning.');

    await expect(app.board.row(first.title).row).toContainText('Still planning.');
    await expect(app.board.titlesIn('In flight')).toHaveText([
      'Rate-limit the events API per API key',
      'CSV export for the delivery log',
      'Bump Node to 22',
    ]);
  });
});

test.describe('work at a gate', () => {
  test('moves to Needs you as the agent hands over, without a reload', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.board.rowIn('In flight', work.title).row).toBeVisible();

    await agents.of(work).handsOver({
      title: 'Plan: rate-limit the events API per API key',
      brief: 'Token bucket in Redis, 5 files, 2 open questions',
    });

    const row = app.board.rowIn('Needs you', work.title);
    await expect(row.stateMark('Waiting on you at a gate')).toBeVisible();
    await expect(row.turn('You')).toBeVisible();
    await expect(row.row).toContainText('Approve the plan');
    await expect(row.row).toContainText('Token bucket in Redis, 5 files, 2 open questions');
    await expect(row.row).toContainText('waiting');
  });

  test('has a Review that opens the work on its handoff', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openBoard();

    await app.board.row(work.title).open('Review').click();

    await expect(app.work.title).toHaveText(work.title);
    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
  });

  test('a step of the human’s own offers Mark done in place of Review', async ({ app, works }) => {
    const work = await works.addAt('Merge');

    await app.openBoard();

    await expect(app.board.row(work.title).open('Mark done')).toBeVisible();
    await expect(app.board.row(work.title).open('Review')).toBeHidden();
  });

  test('Needs you lists the oldest wait first', async ({ app, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(second).handsOver({ title: 'Plan written' });
    await agents.of(first).handsOver({ title: 'Plan written' });

    await app.openBoard();

    await expect(app.board.titlesIn('Needs you')).toHaveText([
      'CSV export for the delivery log',
      'Rate-limit the events API per API key',
    ]);
  });

  test('goes back to In flight once it is approved', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openBoard();

    await api.approve(work.id);

    await expect(app.board.rowIn('In flight', work.title).row).toContainText(
      'Write the tests first',
    );
  });
});

test.describe('the sections', () => {
  test('each counts its rows, in two digits', async ({ app, works }) => {
    await works.addAt('Approve the plan');
    await works.addAt('Approve the plan', { description: 'CSV export for the delivery log' });
    await works.add('Bump Node to 22');

    await app.openBoard();

    await expect(app.board.heading('Needs you')).toHaveText('Needs you 02');
    await expect(app.board.heading('In flight')).toHaveText('In flight 01');
  });

  test('a section with nothing in it is not shown', async ({ app, works }) => {
    await works.add('Bump Node to 22');

    await app.openBoard();

    await expect(app.board.section('In flight')).toBeVisible();
    await expect(app.board.section('Needs you')).toBeHidden();
    await expect(app.board.section('Done today')).toBeHidden();
  });
});

test.describe('finished work', () => {
  test('folds away under Done today, and opens to one-line rows', async ({ app, works }) => {
    const done = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));
    await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.board.heading('Done today')).toHaveText('Done today 01');
    await expect(app.board.rowIn('Done today', done.title).row).toBeHidden();

    await app.board.showDone.click();

    const row = app.board.rowIn('Done today', done.title);
    await expect(row.stateMark('Done')).toBeVisible();
    await expect(row.row).toContainText('1 cycle');
    await expect(row.row).not.toContainText('described');
  });

  test('leaves Needs you as it finishes', async ({ app, api, works }) => {
    const work = await works.addAt('Merge');
    await app.openBoard();

    await api.approve(work.id);

    await expect(app.board.rowIn('Needs you', work.title).row).toBeHidden();
    await expect(app.board.heading('Done today')).toHaveText('Done today 01');
  });
});

test.describe('work that needs the human for another reason', () => {
  test('a failure is in Needs you with its error, and Retry works from the row', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).fails('API error 529: overloaded. Gave up after 5 retries.');
    await app.openBoard();
    const failed = app.board.rowIn('Needs you', work.title);
    await expect(failed.stateMark('Failed')).toBeVisible();
    await expect(failed.turn('Failed')).toBeVisible();
    await expect(failed.row).toContainText('API error 529: overloaded. Gave up after 5 retries.');
    await expect(failed.row).toContainText('stopped');

    await failed.action('Retry').click();

    await expect(app.board.rowIn('In flight', work.title).turn('Agent')).toBeVisible();
  });

  test('a question is in Needs you with the question and a way to answer', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents
      .of(work)
      .asks('Key IDs are logged at debug level. Fix here, or a follow-up?', [
        'Fix it here',
        'File a follow-up issue',
      ]);

    await app.openBoard();

    const row = app.board.rowIn('Needs you', work.title);
    await expect(row.stateMark('The agent is asking you a question')).toBeVisible();
    await expect(row.row).toContainText('Question · Implement');
    await expect(row.row).toContainText(
      'Key IDs are logged at debug level. Fix here, or a follow-up?',
    );
    await expect(row.row).toContainText('asking');
    await expect(row.open('Answer')).toBeVisible();
  });
});

test.describe('work that is held', () => {
  test('paused work stays in flight, says who paused it, and resumes from the row', async ({
    app,
    api,
    works,
  }) => {
    const work = await works.addAt('Implement');
    await api.pause(work.id);
    await app.openBoard();
    const row = app.board.rowIn('In flight', work.title);
    await expect(row.stateMark('Paused by you')).toBeVisible();
    await expect(row.turn('Paused')).toBeVisible();
    await expect(row.row).toContainText('You paused it');

    await row.action('Resume').click();

    await expect(row.turn('Agent')).toBeVisible();
  });
});

test.describe('work in the queue', () => {
  test.use({ agentLimit: 1 });

  test('says its place and what it waits for, and the meter counts it', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    const queued = await works.add('Endpoint settings: validate the URL');

    await app.openBoard();

    const row = app.board.rowIn('In flight', queued.title);
    await expect(row.stateMark('Queued')).toBeVisible();
    await expect(row.turn('Queued')).toBeVisible();
    await expect(row.row).toContainText('Starts when an agent is free. 1 of 1 are running.');
    await expect(row.row).toContainText('#1 in queue');
    await expect(app.agentsMeter).toHaveText('1/1 +1 queued');
  });

  test('can be started now, over the limit', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    const queued = await works.add('Endpoint settings: validate the URL');
    await app.openBoard();
    const row = app.board.row(queued.title);

    await row.action('Start now').click();

    await expect(row.turn('Agent')).toBeVisible();
    await expect(app.agentsMeter).toHaveText('2/1');
  });
});

test.describe('a row', () => {
  test('opens its work', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();

    await app.board.row(work.title).title.click();

    await expect(app.page).toHaveURL(new RegExp(`/work/${work.id}$`));
    await expect(app.work.title).toHaveText('Rate-limit the events API per API key');
  });

  test('carries a cycle chip from its second cycle on', async ({ app, api, works }) => {
    const first = await works.addAt('Approve the plan');
    const second = await works.addAt('Approve the plan', {
      description: 'CSV export for the delivery log',
    });
    await api.requestChanges(second.id, 'Stream it.');

    await app.openBoard();

    await expect(app.board.row(second.title).cycle).toHaveText('Cycle 2');
    await expect(app.board.row(first.title).cycle).toBeHidden();
  });

  test('leaves the board when its work is removed', async ({ app, api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.board.row(work.title).row).toBeVisible();

    await api.removeWork(work.id);

    await expect(app.board.row(work.title).row).toBeHidden();
  });
});
