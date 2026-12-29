import { expect, test } from '../../testers/fixtures.js';

// Work starts from any link, and gathers more as its agent hands things over. T-Flow draws the links
// of GitHub, GitLab and Jira as what they are there: `#412`, `PR #441`, `MR !34`, `PAY-123`. A row of
// the board shows the first few. The work, opened, has them all.

const TICKET = 'https://acme.atlassian.net/browse/PAY-123';
const MERGE_REQUEST = 'https://gitlab.com/acme/switchyard/-/merge_requests/34';
const PAGE = 'https://linear.app/acme/issue/ENG-42';
const REFUND = 'Refund a payment twice';

const pullRequest = (number: number) => ({
  label: 'pull request',
  url: `https://github.com/quietloop/switchyard/pull/${number}`,
});

test.describe('the Add work form, for a flow that takes a link', () => {
  test.use({ defaultFlowTakes: 'link' });

  test('says what the ticket is, and that the agent will read and name it', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.link.fill(TICKET);

    await expect(app.addWork.preview).toContainText('PAY-123');
    await expect(app.addWork.preview).toContainText('Jira');
    await expect(app.addWork.preview).toContainText(
      'Your agent reads it when it starts, and gives the work its title.',
    );
    await expect(app.addWork.branch).toHaveValue('tf/pay-123');
    await expect(app.addWork.start).toBeEnabled();
  });

  test('starts the work under the name of the ticket, until its agent has named it', async ({
    app,
    works,
    agents,
  }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.link.fill(TICKET);
    await app.addWork.start.click();
    await expect(app.board.rowIn('In flight', 'PAY-123').links).toHaveText(['PAY-123']);

    const agent = agents.of(await works.theOnly());
    // The row is there a moment before the agent is.
    await expect(() => agent.names(REFUND)).toPass();

    await expect(app.board.rowIn('In flight', REFUND).links).toHaveText(['PAY-123']);
    await expect(app.board.row('PAY-123').row).toHaveCount(0);
  });

  test('takes a link to any other page', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.link.fill(PAGE);
    await expect(app.addWork.preview).toContainText('linear.app');

    await app.addWork.start.click();

    const row = app.board.rowIn('In flight', 'linear.app/acme/issue/ENG-42');
    await expect(row.links).toHaveText(['linear.app']);
    await expect(row.links).toHaveAttribute('href', PAGE);
  });

  test('says so when what is typed is no link, and does not start', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.link.fill('PAY-123');

    await expect(app.addWork.linkProblem).toHaveText('Give a link that begins with https://.');
    await expect(app.addWork.start).toBeDisabled();
  });
});

test.describe('a row of the board', () => {
  test('has the links its agent handed over, which open where they lead', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).handsOver({
      title: 'Built',
      links: [
        { label: 'merge request', url: MERGE_REQUEST },
        { label: 'ticket', url: TICKET },
      ],
    });

    await app.openBoard();

    const { links } = app.board.row(work.title);
    await expect(links).toHaveText(['MR !34', 'PAY-123']);
    await expect(links.first()).toHaveAttribute('href', MERGE_REQUEST);
    await expect(links.first()).toHaveAttribute('target', '_blank');
    await expect(links.first()).toHaveAttribute('title', `GitLab: ${MERGE_REQUEST}`);
  });

  test('gets a link as soon as it is handed over', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await app.openBoard();
    await expect(app.board.row(work.title).links).toHaveCount(0);

    await agents.of(work).handsOver({ title: 'Built', links: [{ label: 'ticket', url: TICKET }] });

    await expect(app.board.row(work.title).links).toHaveText(['PAY-123']);
  });

  test('shows three, and says how many more there are, which opens them all', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents
      .of(work)
      .handsOver({ title: 'Built', links: [441, 442, 443, 444, 445].map(pullRequest) });
    await app.openBoard();
    const row = app.board.row(work.title);
    await expect(row.links).toHaveText(['PR #441', 'PR #442', 'PR #443']);
    await expect(row.moreLinks).toHaveText('+2');

    await row.moreLinks.click();

    await expect(app.work.title).toHaveText(work.title);
    await expect(app.work.fact('Links').getByRole('link')).toHaveCount(5);
  });

  for (const width of [1440, 1200, 1000]) {
    test(`of work that is done has room for them in a window ${width} wide`, async ({
      app,
      page,
      works,
      agents,
    }) => {
      const work = await works.addAt('Run the code-review agent');
      await agents.of(work).handsOver({
        title: 'Reviewed',
        links: [441, 442, 443, 444, 445].map(pullRequest),
      });
      await works.finish(work);
      await page.setViewportSize({ width, height: 900 });
      await app.openBoard();
      await app.board.showDone.click();

      const row = app.board.rowIn('Done today', work.title);

      await expect(row.links.first()).toBeVisible();
      await expect(row.moreLinks).toBeVisible();
      expect(await row.coveredParts()).toEqual([]);
    });
  }
});

test.describe('a link that a browser can make nothing of, though the server can', () => {
  // The host has a digit before a Hebrew letter, which browsers do not allow.
  const ODD = 'https://1\u05d0.dev/spec';

  test('is on the board like any other, and leaves the rest as it is', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).handsOver({
      title: 'Built',
      links: [{ label: 'the spec', url: ODD }, pullRequest(441)],
    });

    await app.openBoard();

    await expect(app.board.row(work.title).links).toHaveText(['the spec', 'PR #441']);
  });

  test.describe('in the Add work form', () => {
    test.use({ defaultFlowTakes: 'link' });

    test('is taken, and the form stays', async ({ app }) => {
      await app.openBoard();
      await app.addWorkButton.click();

      await app.addWork.link.fill(ODD);

      await expect(app.addWork.preview).toBeVisible();
      await expect(app.addWork.start).toBeEnabled();
    });
  });
});

test.describe('the work, opened', () => {
  test.describe('when it came from a link', () => {
    test.use({ defaultFlowTakes: 'link' });

    test('takes the title its agent gives it, as you look', async ({ app, api, agents }) => {
      const work = await api.addWork({ link: TICKET });
      await app.openWork(work);
      await expect(app.work.title).toHaveText('PAY-123');

      await agents.of(work).names(REFUND);

      await expect(app.work.title).toHaveText(REFUND);
      await expect(app.work.links).toHaveText('PAY-123');
    });
  });

  test('has the first three in its header, and opens Details for the rest', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).handsOver({
      title: 'Built',
      links: [{ label: 'ticket', url: TICKET }, ...[441, 442, 443].map(pullRequest)],
    });
    await app.openWork(work);
    await expect(app.work.links).toHaveText(['PAY-123', 'PR #441', 'PR #442']);

    await app.work.moreLinks.click();

    await expect(app.work.fact('Links')).toContainText('PR #443');
  });

  test('lists every link in Details: its name and its site', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).handsOver({
      title: 'Built',
      links: [
        pullRequest(441),
        { label: 'merge request', url: MERGE_REQUEST },
        { label: 'ticket', url: TICKET },
        { label: 'preview', url: 'https://preview.acme.dev/refunds' },
      ],
    });

    await app.openWork(work, 'details');

    await expect(app.work.fact('Links').getByRole('listitem')).toHaveText([
      'PR #441 GitHub',
      'MR !34 GitLab',
      'PAY-123 Jira',
      'preview preview.acme.dev',
    ]);
    await expect(app.work.fact('Links').getByRole('link', { name: 'PAY-123' })).toHaveAttribute(
      'href',
      TICKET,
    );
  });
});

test.describe('a step that is yours alone, such as Merge', () => {
  test('has a button for each pull and merge request, and for nothing else', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Run the code-review agent');
    await agents.of(work).handsOver({
      title: 'Reviewed',
      links: [
        { label: 'ticket', url: TICKET },
        pullRequest(441),
        pullRequest(442),
        { label: 'merge request', url: MERGE_REQUEST },
      ],
    });
    await works.walkTo(work, 'Merge');

    await app.openWork(work);

    await expect(app.work.panel.getByRole('link', { name: /^Open / })).toHaveText([
      'Open PR #441',
      'Open PR #442',
      'Open MR !34',
    ]);
  });
});
