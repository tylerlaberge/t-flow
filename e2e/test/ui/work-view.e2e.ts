import { expect, test } from '../../testers/fixtures.js';

// Opening a row shows one piece of work. The board folds into a rail on the left, so the human
// can hop between agents. The rest is the work: its header, its large timeline, the agent's
// session, and a side pane with four tabs: Handoff, Attachments, Details, History.

test.describe('the header of a piece of work', () => {
  test('shows its title and whose turn it is', async ({ app, works }) => {
    const working = await works.add('Rate-limit the events API per API key');
    const atGate = await works.addAt('Approve the plan', {
      description: 'CSV export for the delivery log',
    });

    await app.openWork(working);
    await expect(app.work.title).toHaveText('Rate-limit the events API per API key');
    await expect(app.work.turn('Agent')).toBeVisible();

    await app.openWork(atGate);
    await expect(app.work.title).toHaveText('CSV export for the delivery log');
    await expect(app.work.turn('Your turn')).toBeVisible();
  });

  test.describe('of work that came from an issue', () => {
    test.use({ defaultFlowTakes: 'issue' });

    test('links to the GitHub issue the work came from', async ({ app, api }) => {
      const work = await api.addWork({ issue: 412 });

      await app.openWork(work);

      await expect(app.work.issueLink).toHaveText('#412');
      await expect(app.work.issueLink).toHaveAttribute(
        'href',
        'https://github.com/quietloop/switchyard/issues/412',
      );
    });
  });

  test('described work has no issue link', async ({ app, works }) => {
    const work = await works.add('Bump Node to 22');

    await app.openWork(work);

    await expect(app.work.title).toBeVisible();
    await expect(app.work.issueLink).toBeHidden();
  });

  test('shows the branch, which copies its name', async ({ app, works }) => {
    const work = await works.add('Bump Node to 22');
    await app.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await app.openWork(work);

    await app.work.branch.click();

    await expect(app.work.branch).toContainText('tf/bump-node-to-22');
    await expect.poll(() => app.clipboard()).toBe('tf/bump-node-to-22');
  });

  test('links to the pull request once the agent hands one over', async ({
    app,
    works,
    agents,
    project,
  }) => {
    const work = await works.addAt('Write the tests first');
    await project.addPullRequest({
      number: 449,
      url: 'https://github.com/quietloop/switchyard/pull/449',
      title: 'Retry deliveries with backoff and jitter',
      headRefName: work.branch,
      isDraft: true,
      state: 'OPEN',
    });
    await app.openWork(work);
    await expect(app.work.pullRequestLink).toBeHidden();

    await agents.of(work).handsOver({
      title: 'Tests first: 9 tests in 2 files',
      links: [
        { label: 'draft pull request', url: 'https://github.com/quietloop/switchyard/pull/449' },
      ],
    });

    await expect(app.work.pullRequestLink).toHaveText('#449 draft');
    await expect(app.work.pullRequestLink).toHaveAttribute(
      'href',
      'https://github.com/quietloop/switchyard/pull/449',
    );
  });

  test('shows the cycle from the second on, as a way into History', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the plan');
    await api.requestChanges(work.id, 'Use a token bucket.');
    await app.openWork(work);

    await app.work.cycle.click();

    await expect(app.work.cycle).toHaveText('Cycle 2');
    await expect(app.work.tab('History')).toHaveAttribute('aria-selected', 'true');
  });

  test('names the work in the tab title', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await app.openWork(work);

    await expect(app.page).toHaveTitle('Rate-limit the events API per API key — T-Flow');
  });
});

test.describe('which tab opens', () => {
  test('Details while the agent works', async ({ app, works }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work);

    await expect(app.work.tab('Details')).toHaveAttribute('aria-selected', 'true');
  });

  test('Handoff when a gate is open', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');

    await app.openWork(work);

    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
  });

  test('Handoff as soon as the agent hands over, if the human had not picked a tab', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);
    await expect(app.work.tab('Details')).toHaveAttribute('aria-selected', 'true');

    await agents.of(work).handsOver({ title: 'Plan written' });

    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
  });

  test('the tab the address names', async ({ app, works }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work, 'attachments');

    await expect(app.work.tab('Attachments')).toHaveAttribute('aria-selected', 'true');
  });

  test('a picked tab is kept in the address, so a reload opens it again', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.tab('History').click();
    await app.page.reload();

    await expect(app.page).toHaveURL(/tab=history/);
    await expect(app.work.tab('History')).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('the rail', () => {
  test('lists all work in the board’s sections, and marks the one that is open', async ({
    app,
    works,
  }) => {
    const atGate = await works.addAt('Approve the plan');
    const working = await works.add('CSV export for the delivery log');

    await app.openWork(working);

    await expect(app.work.rail).toContainText('Needs you 01');
    await expect(app.work.rail).toContainText('In flight 01');
    await expect(app.work.railItem(atGate.title)).toContainText('Approve the plan');
    await expect(app.work.railItem(working.title)).toContainText('Write the plan');
    await expect(app.work.railItem(working.title)).toHaveAttribute('aria-current', 'page');
  });

  test('hops to another piece of work', async ({ app, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await app.openWork(first);

    await app.work.railItem(second.title).click();

    await expect(app.work.title).toHaveText('CSV export for the delivery log');
    await expect(app.page).toHaveURL(new RegExp(`/work/${second.id}`));
  });

  test('follows the board as work changes hands', async ({ app, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await app.openWork(first);
    await expect(app.work.rail).toContainText('In flight 02');

    await agents.of(second).handsOver({ title: 'Plan written' });

    await expect(app.work.rail).toContainText('Needs you 01');
    await expect(app.work.railItem(second.title)).toContainText('Approve the plan');
  });

  test('leads back to the board', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);

    await app.work.rail.getByRole('link', { name: 'Board' }).click();

    await expect(app.board.row(work.title).row).toBeVisible();
  });
});

test.describe('Details', () => {
  test('tells what the work is, as it was described', async ({ app, works }) => {
    const work = await works.add(
      'Bump Node to 22 and fix the Docker build\n\nThe image still installs Node 20.',
    );

    await app.openWork(work, 'details');

    await expect(app.work.details('The work')).toContainText('The image still installs Node 20.');
  });

  test('lists the facts: flow, cycle, branch and worktree', async ({ app, works, project }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work, 'details');

    await expect(app.work.fact('Flow')).toHaveText('GitHub issue 5 stages · 4 gates');
    await expect(app.work.fact('Cycle')).toHaveText('1');
    await expect(app.work.fact('Branch')).toContainText(work.branch);
    await expect(app.work.fact('Worktree')).toContainText(project.worktreesDirectory);
    await expect(app.work.fact('Pull request')).toHaveText('none yet');
  });

  test('says when changes were requested, and where', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the code');
    await api.requestChanges(work.id, 'Replays must keep their key.');

    await app.openWork(work, 'details');

    await expect(app.work.fact('Cycle')).toHaveText(
      '2 changes requested once, at Approve the code',
    );
  });

  test('shows what the agent is on now, with its todo list', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).plans([
      { text: 'Add the replay_of column and its migration', state: 'done' },
      { text: 'Cap a replay at 500 deliveries', state: 'current' },
      { text: 'Update the OpenAPI spec', state: 'pending' },
    ]);

    await app.openWork(work, 'details');

    await expect(app.work.details('Now')).toContainText('Develop · Implement');
    await expect(app.work.todoList).toHaveAccessibleName("The agent's todo list: 1 of 3 done");
    await expect(app.work.todoList.getByRole('listitem')).toHaveText([
      'Add the replay_of column and its migration',
      'Cap a replay at 500 deliveries',
      'Update the OpenAPI spec',
    ]);
  });

  test('shows what the work has cost so far', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).reports({ inputTokens: 1_840_000, outputTokens: 96_000, costUsd: 7.42 });

    await app.openWork(work, 'details');

    await expect(app.work.fact('Tokens')).toHaveText('1.84M in · 96k out about $7.42');
  });

  test('tells how long each stage of this cycle took the agent, and waited on the human', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work, 'details');

    const time = app.work.details('Time, this cycle');
    await expect(time.getByRole('columnheader')).toHaveText(['Stage', 'Agent', 'Waiting on you']);
    await expect(time.getByRole('row')).toContainText(['Stage', 'Plan', 'TDD', 'Develop']);
  });
});

test.describe('History', () => {
  test('tells each cycle, newest first, with the human’s notes quoted', async ({
    app,
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');
    await api.approve(work.id, 'Good. Keep it per API key.');
    await works.walkTo(work, 'Review the tests');
    await api.requestChanges(work.id, 'Replays must keep their key.');

    await app.openWork(work, 'history');

    await expect(app.work.cycleOfHistory(2)).toContainText('now');
    await expect(app.work.cycleOfHistory(2)).toContainText('Plan · Write the plan');
    const first = app.work.cycleOfHistory(1);
    await expect(first).toContainText('ended when you asked for changes');
    await expect(first).toContainText('You requested changes at Review the tests · back to Plan');
    await expect(first).toContainText('Replays must keep their key.');
    await expect(first).toContainText('You approved: Approve the plan');
    await expect(first).toContainText('Good. Keep it per API key.');
    await expect(first).toContainText('You added the work');
  });

  test('each decision links to the handoff that was judged', async ({
    app,
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver({ title: 'Plan: a bucket per API key' });
    await api.approve(work.id);
    await app.openWork(work, 'history');

    await app.work.cycleOfHistory(1).getByRole('link', { name: 'handoff' }).click();

    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
    await expect(app.work.handoff.title).toHaveText('Plan: a bucket per API key');
  });
});

test.describe('stopping and discarding', () => {
  test('is under More, and asks first, naming what will go', async ({ app, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.more.click();
    await app.work.menuItem('Stop and discard').click();

    await expect(app.work.confirmDiscard).toContainText('Rate-limit the events API per API key');
    await expect(app.work.confirmDiscard).toContainText(work.branch);
    await expect(app.work.confirmDiscard).toContainText(
      'Uncommitted changes in its worktree are lost.',
    );
  });

  test('confirming removes the work and returns to the board', async ({ app, api, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);
    await app.work.more.click();
    await app.work.menuItem('Stop and discard').click();

    await app.work.confirmDiscard.getByRole('button', { name: 'Stop and discard' }).click();

    await expect(app.board.emptyHeading).toBeVisible();
    expect(await api.listWork()).toEqual([]);
  });

  test('cancelling keeps the work', async ({ app, api, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);
    await app.work.more.click();
    await app.work.menuItem('Stop and discard').click();

    await app.work.confirmDiscard.getByRole('button', { name: 'Keep it' }).click();

    await expect(app.work.confirmDiscard).toBeHidden();
    expect((await api.work(work.id)).state).toBe('working');
  });
});

test.describe('pausing from the header', () => {
  test('Pause holds the agent, and Resume sets it going again', async ({ app, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.pause.click();
    await expect(app.work.turn('Paused')).toBeVisible();
    await app.work.resume.click();

    await expect(app.work.turn('Agent')).toBeVisible();
  });
});

test.describe('an address that names no work', () => {
  test('says so, and leads back to the board', async ({ app }) => {
    await app.openWork({ id: 'no-such-work' });

    await expect(app.work.notFound).toBeVisible();
    await app.page.getByRole('link', { name: 'Back to the board' }).click();
    await expect(app.board.emptyHeading).toBeVisible();
  });

  test('work removed while it is open says so too', async ({ app, api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);
    await expect(app.work.title).toBeVisible();

    await api.removeWork(work.id);

    await expect(app.work.notFound).toBeVisible();
  });
});
