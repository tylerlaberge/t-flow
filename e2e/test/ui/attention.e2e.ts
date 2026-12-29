import { expect, test } from '../../testers/fixtures.js';

// The developer is often in another window. T-Flow says what waits on them four ways: a pill in
// the top bar that counts and lists it, the tab's title, the tab's icon, and a browser
// notification raised only while the page is out of view.

test.describe('the pill in the top bar', () => {
  test('says All clear when nothing waits', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');

    await app.openBoard();

    await expect(app.attention).toHaveText('All clear');
  });

  test('counts what waits on the human: gates, questions and failures', async ({
    app,
    works,
    agents,
  }) => {
    await works.addAt('Approve the plan');
    const asking = await works.add('CSV export for the delivery log');
    await agents.of(asking).asks('Stream it, or build it in memory?', ['Stream', 'In memory']);
    const failing = await works.add('Bump Node to 22');
    await agents.of(failing).fails('API error 529: overloaded.');

    await app.openBoard();

    await expect(app.attention).toHaveText('3 need you');
  });

  test('says "needs" for one', async ({ app, works }) => {
    await works.addAt('Approve the plan');

    await app.openBoard();

    await expect(app.attention).toHaveText('1 needs you');
  });

  test('follows the work as it changes hands', async ({ app, api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.attention).toHaveText('All clear');

    await agents.of(work).handsOver({ title: 'Plan written' });
    await expect(app.attention).toHaveText('1 needs you');
    await api.approve(work.id);

    await expect(app.attention).toHaveText('All clear');
  });

  test('opens a list of what waits, oldest first, each saying what to do', async ({
    app,
    works,
    agents,
  }) => {
    const failing = await works.add('Flaky: delivery-worker integration test times out on CI');
    await agents.of(failing).fails('API error 529: overloaded.');
    await works.addAt('Review the tests', { description: 'Retry webhook deliveries with backoff' });
    const asking = await works.add('Move signing secrets to envelope encryption');
    await agents.of(asking).asks('Fix it here?', ['Yes', 'No']);
    await app.openBoard();

    await app.attention.click();

    await expect(app.waitingList.getByRole('link')).toContainText([
      'Failed · Write the plan',
      'Review the tests',
      'Answer a question',
    ]);
    await expect(app.waitingList.getByRole('link')).toContainText([
      'Flaky: delivery-worker integration test times out on CI',
      'Retry webhook deliveries with backoff',
      'Move signing secrets to envelope encryption',
    ]);
  });

  test('each line of the list opens its work', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');
    await app.openBoard();
    await app.attention.click();

    await app.waitingList.getByRole('link', { name: /Review the tests/ }).click();

    await expect(app.work.title).toHaveText(work.title);
    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
  });

  test('is on every view', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');

    await app.openFlows();
    await expect(app.attention).toHaveText('1 needs you');
    await app.openWork(work);

    await expect(app.attention).toHaveText('1 needs you');
  });
});

test.describe('the N key', () => {
  test('opens the thing that has waited longest', async ({ app, works }) => {
    const oldest = await works.addAt('Approve the plan');
    await works.addAt('Approve the plan', { description: 'CSV export for the delivery log' });
    await app.openBoard();
    await expect(app.attention).toHaveText('2 need you');

    await app.page.keyboard.press('n');

    await expect(app.work.title).toHaveText(oldest.title);
  });

  test('from a piece of work, opens the next one waiting', async ({ app, works }) => {
    const first = await works.addAt('Approve the plan');
    const second = await works.addAt('Approve the plan', {
      description: 'CSV export for the delivery log',
    });
    await app.openWork(first);
    await expect(app.work.title).toHaveText(first.title);

    await app.page.keyboard.press('n');

    await expect(app.work.title).toHaveText(second.title);
  });

  test('does nothing when nothing waits', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.attention).toHaveText('All clear');

    await app.page.keyboard.press('n');

    await expect(app.page).toHaveURL(/\/$/);
  });
});

test.describe('the tab’s title', () => {
  test('leads with the count, then the oldest thing waiting and its work', async ({
    app,
    works,
  }) => {
    await works.addAt('Review the tests', { description: 'Retry webhook deliveries with backoff' });
    await works.addAt('Approve the plan');

    await app.openBoard();

    await expect(app.page).toHaveTitle(
      '(2) Review the tests · Retry webhook deliveries with backoff — T-Flow',
    );
  });

  test('says how many agents work when nothing waits', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    await app.openBoard();

    await expect(app.page).toHaveTitle('T-Flow · 2 working');
  });

  test('is plain when there is no work', async ({ app }) => {
    await app.openBoard();

    await expect(app.page).toHaveTitle('T-Flow');
  });

  test('changes as soon as something waits', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.page).toHaveTitle('T-Flow · 1 working');

    await agents.of(work).handsOver({ title: 'Plan written' });

    await expect(app.page).toHaveTitle(
      '(1) Approve the plan · Rate-limit the events API per API key — T-Flow',
    );
  });
});

test.describe('the tab’s icon', () => {
  test('gains a mark while something waits, and loses it after', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openBoard();
    await expect.poll(() => app.favicon()).toContain('favicon-attn');

    await api.approve(work.id);

    await expect.poll(() => app.favicon()).not.toContain('favicon-attn');
  });
});

test.describe('a browser notification, while the developer is in another window', () => {
  test.describe('for work that came from an issue', () => {
    test.use({ defaultFlowTakes: 'link' });

    test('is raised when a gate opens: the step to do, then the work and where it stands', async ({
      app,
      api,
      agents,
    }) => {
      const added = await api.addWork({
        link: 'https://github.com/quietloop/switchyard/issues/412',
      });
      await agents.of(added).names('Rate-limit the events API per API key');
      const work = await api.work(added.id);
      await app.watchNotifications({ away: true });
      await app.openBoard();
      await expect(app.board.row(work.title).row).toBeVisible();

      await agents.of(work).handsOver({ title: 'Plan written' });

      await expect
        .poll(() => app.notifications())
        .toEqual([
          {
            title: 'Approve the plan',
            body: 'Rate-limit the events API per API key · #412 · Plan, cycle 1',
          },
        ]);
    });
  });

  test('for a question, carries the question itself', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await app.watchNotifications({ away: true });
    await app.openBoard();
    await expect(app.board.row(work.title).row).toBeVisible();

    await agents.of(work).asks('Fix it here, or as a follow-up?', ['Fix it here', 'Follow-up']);

    await expect
      .poll(() => app.notifications())
      .toEqual([
        {
          title: 'Fix it here, or as a follow-up?',
          body: 'Rate-limit the events API per API key · Develop, cycle 1',
        },
      ]);
  });

  test('for a failure, carries the error', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await app.watchNotifications({ away: true });
    await app.openBoard();
    await expect(app.board.row(work.title).row).toBeVisible();

    await agents.of(work).fails('API error 529: overloaded.');

    await expect
      .poll(() => app.notifications())
      .toEqual([
        {
          title: 'Failed: Rate-limit the events API per API key',
          body: 'API error 529: overloaded.',
        },
      ]);
  });

  test('is not raised for a step that ends with no gate, nor for what the agent says', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await app.watchNotifications({ away: true });
    await app.openBoard();
    await expect(app.board.row(work.title).row).toContainText('Implement');

    await agents.of(work).says('Implementing.');
    await agents.of(work).handsOver({ title: 'Implemented' });

    await expect(app.board.row(work.title).row).toContainText('Run the code-review agent');
    expect(await app.notifications()).toEqual([]);
  });

  test('is not raised for what already waited when the app was opened', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.watchNotifications({ away: true });

    await app.openBoard();

    await expect(app.board.row(work.title).row).toBeVisible();
    expect(await app.notifications()).toEqual([]);
  });
});

test.describe('while the developer is looking at the app', () => {
  test('no notification is raised: the board itself shows it', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.watchNotifications({ away: false });
    await app.openBoard();
    await expect(app.board.row(work.title).row).toBeVisible();

    await agents.of(work).handsOver({ title: 'Plan written' });

    await expect(app.attention).toHaveText('1 needs you');
    expect(await app.notifications()).toEqual([]);
  });
});
