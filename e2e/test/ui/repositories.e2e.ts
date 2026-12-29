import { expect, test } from '../../testers/fixtures.js';
import { RecordedBoard } from '../../testers/project/recorded-board.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// There is one board for every repository, and the app is opened from one of them, or from none. It
// shows all the work there is, each row with the name of its repository. New work goes to the one you
// are in, unless you pick another.
//
// Here `switchyard` is the repository T-Flow was started in, and `ledger` is another.

const MINE = 'Rate-limit the events API per API key';
const OTHER = 'Round half to even in the trial balance';

test.describe('the board, while T-Flow knows of one repository', () => {
  test('names it on every row, and says where it is', async ({ app, works, project }) => {
    await works.add(MINE);

    await app.openBoard();

    await expect(app.board.rowIn('In flight', MINE).repository).toHaveText('quietloop/switchyard');
    await expect(app.board.row(MINE).repository).toHaveAttribute(
      'title',
      `Works in ${project.directory}`,
    );
  });

  test('names it on the work that is done too', async ({ app, works }) => {
    const { title } = await works.finish(await works.add(MINE));

    await app.openBoard();
    await app.board.showDone.click();

    await expect(app.board.rowIn('Done today', title).repository).toHaveText(
      'quietloop/switchyard',
    );
  });
});

test.describe('a row of work that is done, which is one line', () => {
  test.use({ defaultFlowTakes: 'issue' });

  for (const width of [1440, 1200, 1000]) {
    test(`has room for the name in a window ${width} wide: nothing is drawn over anything`, async ({
      app,
      page,
      api,
      project,
      agents,
      works,
      ledger,
    }) => {
      const added = await api.in('switchyard').addWork({ issue: 412 });
      const work = await works.walkTo(added, 'Run the code-review agent');
      const url = 'https://github.com/quietloop/switchyard/pull/441';
      await project.addPullRequest({
        number: 441,
        url,
        title: MINE,
        headRefName: work.branch,
        isDraft: false,
        state: 'OPEN',
      });
      await agents
        .of(work)
        .handsOver({ title: 'Reviewed', links: [{ label: 'pull request', url }] });
      await works.finish(work);
      await ledger.works.finish(await ledger.works.add(OTHER, { flow: 'quick-fix' }));
      await page.setViewportSize({ width, height: 900 });

      await app.openBoard();
      await app.board.showDone.click();

      await expect(app.board.rowIn('Done today', MINE).row).toContainText('#412');
      await expect(app.board.rowIn('Done today', MINE).row).toContainText('#441');
      for (const done of [MINE, OTHER]) {
        const row = app.board.rowIn('Done today', done);
        await expect(row.repository).toBeVisible();
        expect(await row.coveredParts()).toEqual([]);
      }
    });
  }
});

test.describe('the board, opened in one of several repositories', () => {
  test('shows the work of all, each with the name of its repository', async ({
    app,
    works,
    project,
    ledger,
  }) => {
    await works.add(MINE);
    await ledger.works.add(OTHER);

    await app.openBoardIn('switchyard');

    await expect(app.repository).toHaveText('quietloop/switchyard');
    await expect(app.board.rowIn('In flight', OTHER).repository).toHaveText('quietloop/ledger');
    await expect(app.board.row(OTHER).repository).toHaveAttribute(
      'title',
      `Works in ${ledger.project.directory}`,
    );
    await expect(app.board.rowIn('In flight', MINE).repository).toHaveText('quietloop/switchyard');
    await expect(app.board.row(MINE).repository).toHaveAttribute(
      'title',
      `Works in ${project.directory}`,
    );
  });

  test('draws every name the same, that of the repository you are in and that of any other', async ({
    app,
    works,
    ledger,
  }) => {
    await works.add(MINE);
    await ledger.works.add(OTHER);

    for (const [openedIn, here, elsewhere] of [
      ['switchyard', MINE, OTHER],
      ['ledger', OTHER, MINE],
    ] as const) {
      await app.openBoardIn(openedIn);
      await expect(app.board.row(here).repository).toBeVisible();

      expect(await app.board.row(elsewhere).colorOfRepository()).toBe(
        await app.board.row(here).colorOfRepository(),
      );
    }
  });

  test('names both when it is opened in the other', async ({ app, works, ledger }) => {
    await works.add(MINE);
    await ledger.works.add(OTHER);

    await app.openBoardIn('ledger');

    await expect(app.repository).toHaveText('quietloop/ledger');
    await expect(app.board.row(MINE).repository).toHaveText('quietloop/switchyard');
    await expect(app.board.row(OTHER).repository).toHaveText('quietloop/ledger');
  });

  test('stays in that repository from view to view, and after a reload', async ({
    app,
    works,
    ledger,
  }) => {
    await works.add(MINE);
    await ledger.works.add(OTHER);
    await app.openBoardIn('ledger');

    await app.viewLink('Flows').click();
    await expect(app.repository).toHaveText('quietloop/ledger');
    await app.viewLink('Board').click();
    await app.page.reload();

    await expect(app.repository).toHaveText('quietloop/ledger');
    await expect(app.board.row(MINE).repository).toHaveText('quietloop/switchyard');
  });

  test('shows work of a repository that was opened elsewhere since, without a reload', async ({
    app,
    project,
    api,
  }) => {
    await app.openBoardIn('switchyard');
    const ledger = await project.another('ledger');

    await new TFlowCli(ledger).start('--no-open');
    await api.in('ledger').trust();
    await api.in('ledger').addWork({ description: OTHER });

    await expect(app.board.row(OTHER).repository).toHaveText('quietloop/ledger');
  });
});

test.describe('the board, opened in no repository', () => {
  test('names the repository on every row, and none as the one you are in', async ({
    app,
    works,
    ledger,
  }) => {
    await works.add(MINE);
    await ledger.works.add(OTHER);

    await app.openBoard();

    await expect(app.board.row(MINE).repository).toHaveText('quietloop/switchyard');
    await expect(app.board.row(OTHER).repository).toHaveText('quietloop/ledger');
    await expect(app.repository).toBeHidden();
  });

  test('says how to begin while T-Flow knows of no repository', async ({
    page,
    project,
    others,
  }) => {
    const { server } = await others.startIn(await project.folderOfNoRepository());

    await page.goto(server.urlWithKey);

    await expect(page.getByRole('heading', { name: 'No repository yet.' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('Run t-flow start in a git repository');
    await expect(page.getByRole('banner').getByRole('button', { name: 'Add work' })).toBeDisabled();
  });
});

test.describe('what needs you', () => {
  test('is counted over all repositories, and the list names the repository of what is elsewhere', async ({
    app,
    works,
    ledger,
  }) => {
    await works.addAt('Approve the plan', { description: MINE });
    await ledger.works.addAt('Approve the plan', { description: OTHER });
    await app.openBoardIn('switchyard');
    await expect(app.attention).toHaveText('2 need you');

    await app.attention.click();

    const [mine, other] = [MINE, OTHER].map((title) =>
      app.waitingList.getByRole('link').filter({ hasText: title }),
    );
    await expect(other ?? app.waitingList).toContainText('quietloop/ledger');
    await expect(mine ?? app.waitingList).not.toContainText('quietloop/switchyard');
  });
});

test.describe('a piece of work, opened', () => {
  test('says which repository it is in and where that is, whichever you are in', async ({
    app,
    project,
    works,
    ledger,
  }) => {
    const mine = await works.add(MINE);
    const other = await ledger.works.add(OTHER);
    await app.openBoardIn('switchyard');

    await app.openWork(other, 'details');
    await expect(app.work.fact('Repository')).toContainText('quietloop/ledger');
    await expect(app.work.fact('Repository')).toContainText(ledger.project.directory);

    await app.openWork(mine, 'details');
    await expect(app.work.fact('Repository')).toContainText('quietloop/switchyard');
    await expect(app.work.fact('Repository')).toContainText(project.directory);
  });
});

test.describe('adding work, with several repositories', () => {
  test('goes to the repository you are in, unless you pick another', async ({
    app,
    api,
    ledger,
  }) => {
    await app.openBoardIn('ledger');
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.repositories).toHaveText(['quietloop/switchyard', 'quietloop/ledger']);
    await app.addWork.describe(OTHER);
    await expect(app.board.row(OTHER).row).toBeVisible();

    await app.addWorkButton.click();
    await app.addWork.repository.selectOption('quietloop/switchyard');
    await app.addWork.describe(MINE);

    await expect(app.board.row(MINE).repository).toHaveText('quietloop/switchyard');
    expect((await api.listWork()).map(({ repository }) => repository)).toEqual([
      'ledger',
      'switchyard',
    ]);
    expect(await ledger.project.worktrees()).toHaveLength(1);
  });

  test('asks which one when you are in none: nothing starts before you pick it', async ({
    app,
    works,
    ledger,
  }) => {
    await works.add('Bump Node to 22');
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.description.fill(OTHER);
    await expect(app.addWork.pickedRepository).toHaveText('Pick a repository');
    await expect(app.addWork.start).toBeDisabled();
    await app.addWork.repository.selectOption('quietloop/ledger');
    await app.addWork.start.click();

    await expect(app.board.row(OTHER).repository).toHaveText('quietloop/ledger');
    expect(await ledger.project.worktrees()).toHaveLength(1);
  });

  test('offers only the repositories that are there, and that you trust', async ({
    app,
    api,
    project,
    ledger,
  }) => {
    await new TFlowCli(await project.another('theirs')).start('--no-open');
    await ledger.project.deleteLocalCopy();
    await expect
      .poll(async () => (await api.repositories()).map(({ standing }) => standing))
      .toEqual(['ready', 'not-there', 'not-trusted']);
    await new TFlowCli(await project.another('mine')).start('--no-open');
    await api.in('mine').trust();
    await app.openBoardIn('switchyard');

    await app.addWorkButton.click();

    await expect(app.addWork.repositories).toHaveText(['quietloop/switchyard', 'quietloop/mine']);
  });
});

test.describe('a repository you have not trusted yet, on a board with others', () => {
  test('is asked about when you open T-Flow in it, and Not now leaves you your board', async ({
    app,
    api,
    project,
    works,
  }) => {
    await works.add(MINE);
    await new TFlowCli(await project.another('theirs')).start('--no-open');
    await app.openBoardIn('theirs');
    await expect(app.trustQuestion).toContainText('quietloop/theirs');

    await app.trustLater.click();

    await expect(app.trustQuestion).toBeHidden();
    await expect(app.board.row(MINE).repository).toHaveText('quietloop/switchyard');
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('Pick a repository');
    await expect(app.addWork.repositories.filter({ hasText: 'quietloop/theirs' })).toHaveCount(0);
    await app.addWork.close.click();
    await app.notTrustedYet.click();
    await expect(app.trustQuestion).toBeVisible();
    expect((await api.in('theirs').project()).trust.isGiven).toBe(false);
  });

  test('is not asked about from elsewhere: its work is on hold, and asks for the trust it needs', async ({
    app,
    project,
    server: _,
  }) => {
    const ledger = await project.another('ledger');
    await (await RecordedBoard.read('ledger')).leaveIn(ledger, { trust: 'never-asked' });
    await new TFlowCli(ledger).start('--no-open');

    await app.openBoardIn('switchyard');
    const held = app.board.rowIn('On hold', OTHER);
    await expect(held.row).toContainText('You have not trusted this repository yet');
    await expect(app.trustQuestion).toBeHidden();
    await expect(app.attention).toHaveText('All clear');

    await held.action('Trust…').click();
    await expect(app.trustQuestion).toContainText('quietloop/ledger');
    await app.trustButton.click();

    await expect(app.board.rowIn('In flight', OTHER).row).toContainText('Resumed');
    await expect(app.attention).toHaveText('1 needs you');
  });
});

test.describe('a repository that is not there', () => {
  test('has its work on hold, with where it was, and the work can be read', async ({
    app,
    works,
    agents,
    ledger,
    server,
  }) => {
    const work = await ledger.works.add(OTHER);
    await agents.of(work).says('Reading the rounding rules.');
    await works.add(MINE);
    await server.stop();
    await ledger.project.deleteLocalCopy();
    await server.start();

    await app.openBoardIn('switchyard');

    const held = app.board.rowIn('On hold', OTHER);
    await expect(held.row).toContainText(`Its repository is not at ${ledger.project.directory}`);
    await expect(app.board.rowIn('In flight', MINE).row).toBeVisible();
    await expect(app.board.rowIn('In flight', OTHER).row).toBeHidden();
    await held.title.click();
    await expect(app.work.title).toHaveText(OTHER);
    await expect(app.work.session.log).toContainText('Reading the rounding rules.');
  });
});
