import { dirname } from 'node:path';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowApp } from '../../testers/ui/t-flow-app.js';

// The Add work form always says which repository the work goes to. One that is not on the board yet is
// added from there: you say which folder it is in, and whether you trust it, and you are back in the
// form with that repository picked.
//
// Here `switchyard` is the repository T-Flow was started in, and `ledger` is another on this machine,
// which T-Flow has never been told of.

const TASK = 'Round half to even in the trial balance';

test.describe('the Add work form, while T-Flow knows of one repository', () => {
  test('says which one the work goes to, and offers to add another', async ({ app }) => {
    await app.openBoard();

    await app.addWorkButton.click();

    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');
    await expect(app.addWork.repositories).toHaveText(['quietloop/switchyard']);
    await expect(app.addWork.addRepository).toBeVisible();
  });
});

test.describe('adding a repository from the form', () => {
  test('asks for its folder, and begins next to the repository you are in', async ({
    app,
    project,
  }) => {
    await app.openBoard();
    await app.addWorkButton.click();

    await app.addWork.addRepository.click();

    await expect(app.addRepository.folder).toHaveValue(`${dirname(project.directory)}/`);
    await expect(app.addRepository.folder).toBeFocused();
    await expect(app.addRepository.dialog).toContainText(
      'T-Flow asks whether you trust it before any agent runs there.',
    );
  });

  test('asks whether you trust it, and then has it picked: the work goes there', async ({
    app,
    project,
  }) => {
    const ledger = await project.another('ledger');
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.description.fill(TASK);

    await app.addWork.addRepository.click();
    await app.addRepository.open(ledger.directory);
    await expect(app.trustQuestion).toContainText('quietloop/ledger');
    await expect(app.trustQuestion).toContainText(ledger.directory);
    await app.trustButton.click();

    await expect(app.trustQuestion).toBeHidden();
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.description).toHaveValue(TASK);
    await app.addWork.start.click();
    await expect(app.board.row(TASK).repository).toHaveText('quietloop/ledger');
    expect(await ledger.worktrees()).toHaveLength(1);
    expect(await project.worktrees()).toEqual([]);
  });

  test('picks one that is on the board already, and trusted, without asking again', async ({
    app,
    ledger,
  }) => {
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();

    await app.addWork.addRepository.click();
    await app.addRepository.open(ledger.project.directory);

    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.trustQuestion).toBeHidden();
    await expect(app.addWork.repositories).toHaveText(['quietloop/switchyard', 'quietloop/ledger']);
  });

  test('says why a folder is not taken, and lets you put it right', async ({ app, project }) => {
    const ledger = await project.another('ledger');
    const { directory } = await project.folderOfNoRepository();
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.addRepository.click();

    await app.addRepository.open(directory);

    await expect(app.addRepository.problem).toContainText(`${directory} is not a git repository`);
    await expect(app.addRepository.folder).toHaveValue(directory);
    await app.addRepository.open(ledger.directory);
    await expect(app.trustQuestion).toContainText('quietloop/ledger');
  });

  test('Cancel leaves the form as it was, and adds nothing', async ({ app, api }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.description.fill(TASK);
    await app.addWork.addRepository.click();

    await app.addRepository.cancel.click();

    await expect(app.addRepository.dialog).toBeHidden();
    await expect(app.addWork.description).toHaveValue(TASK);
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');
    expect(await api.repositories()).toHaveLength(1);
  });

  test('Escape shuts the question alone, and not the form under it', async ({ app }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.description.fill(TASK);
    await app.addWork.addRepository.click();
    await expect(app.addRepository.folder).toBeFocused();

    await app.page.keyboard.press('Escape');

    await expect(app.addRepository.dialog).toBeHidden();
    await expect(app.addWork.description).toHaveValue(TASK);
  });

  test('Not now leaves it on the board untrusted, and the form where it was', async ({
    app,
    api,
    project,
  }) => {
    const ledger = await project.another('ledger');
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();
    await app.addWork.description.fill(TASK);
    await app.addWork.addRepository.click();
    await app.addRepository.open(ledger.directory);

    await app.trustLater.click();

    await expect(app.trustQuestion).toBeHidden();
    await expect(app.addWork.description).toHaveValue(TASK);
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');
    await expect(app.addWork.repositories).toHaveText(['quietloop/switchyard']);
    expect((await api.repositories()).map(({ standing }) => standing)).toEqual([
      'ready',
      'not-trusted',
    ]);
  });
});

test.describe('the board while T-Flow knows of no repository', () => {
  test('offers to add one, and takes work once you trust it', async ({ page, project, others }) => {
    const ledger = await project.another('ledger');
    const { server } = await others.startIn(await project.folderOfNoRepository());
    const app = new TFlowApp(page, server);
    await page.goto(server.urlWithKey);

    await app.board.emptyAddRepository.click();
    await app.addRepository.open(ledger.directory);
    await app.trustButton.click();

    await expect(app.trustQuestion).toBeHidden();
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
  });
});
