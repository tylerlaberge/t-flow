import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { standingCalled } from './app-by-itself';
import { OtherRepositories } from './other-repositories';

// Several repositories on the board of the browser: what a row says of its own, and what is on hold. A
// repository goes by its folder.

const boardOf = async (world: TFlowWorld) => (await world.app()).board;

const directoryOf = async (world: TFlowWorld, folder: string) =>
  (await world.its(OtherRepositories).of(folder)).directory;

// What is on the board

When(
  'the human starts T-Flow in quietloop\\/ledger, trusts it, and adds the work {string} there',
  async (world: TFlowWorld, title: string) => {
    const works = await world.its(OtherRepositories).worksOfLedger();
    world.work.add(await works.add(title));
  },
);

/** Each is called for its folder: quietloop/mine is in "mine". */
Given('these repositories are on the board too:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  for (const { repository = '', 'how it stands': words = '' } of table.hashes()) {
    const folder = repository.replace('quietloop/', '');
    await world.its(OtherRepositories).putOnTheBoard(folder);
    if (words === 'ready') await api.in(folder).trust();
    const known = (await api.repositories()).find(({ id }) => id === folder);
    expectThat(known).toMatchObject({ name: repository, standing: standingCalled(words) });
  }
});

/** Every one there is, in the order in which T-Flow was opened in them. A folder is named from the one that all are in. */
Then('T-Flow has these repositories on the board:', async (world: TFlowWorld, table: DataTable) => {
  const { api, project } = await world.tFlow();
  const expected = table.hashes().map(({ repository, folder, 'how it stands': words = '' }) => ({
    name: repository,
    standing: standingCalled(words),
    ...(folder !== undefined && { directory: project.outside(folder) }),
  }));
  await expectThat.poll(() => api.repositories()).toHaveLength(expected.length);
  await expectThat.poll(() => api.repositories()).toMatchObject(expected);
});

// What a row says of its repository

Then(
  '{string} has the row {string}, which names the repository {string}',
  async (world: TFlowWorld, section: string, title: string, name: string) => {
    await expect((await boardOf(world)).rowIn(section, title).repository).toHaveText(name);
  },
);

Then(
  'the repository on the row {string}, when pointed at, says "Works in" and the folder {string}',
  async (world: TFlowWorld, title: string, folder: string) => {
    const words = `Works in ${await directoryOf(world, folder)}`;
    await expect((await boardOf(world)).row(title).repository).toHaveAttribute('title', words);
  },
);

Then(
  'the rows {string} and {string} name their repositories in one color',
  async (world: TFlowWorld, one: string, other: string) => {
    const board = await boardOf(world);
    await expect(board.row(one).repository).toBeVisible();
    await expect(board.row(other).repository).toBeVisible();
    expect(await board.row(one).colorOfRepository()).toBe(
      await board.row(other).colorOfRepository(),
    );
  },
);

Then(
  'under {string}, each of these rows shows its repository, and no words on it are drawn over what stands beside them:',
  async (world: TFlowWorld, section: string, table: DataTable) => {
    const board = await boardOf(world);
    for (const [title = ''] of table.raw()) {
      const row = board.rowIn(section, title);
      await expect(row.repository).toBeVisible();
      expect(await row.coveredParts()).toEqual([]);
    }
  },
);

Then(
  'the row {string} says that its repository is not at the folder {string}',
  async (world: TFlowWorld, title: string, folder: string) => {
    const words = `Its repository is not at ${await directoryOf(world, folder)}`;
    await expect((await boardOf(world)).row(title).row).toContainText(words);
  },
);

/** Looked at once the app knows of the repositories: only then does it say what waits. */
Then('the top bar names no repository', async (world: TFlowWorld) => {
  const { attention, repository } = await world.app();
  await expect(attention).toBeVisible();
  await expect(repository).toHaveCount(0);
});

// What says it elsewhere in the app

Then(
  'the list of what waits says of {string} that it is in {string}',
  async (world: TFlowWorld, title: string, name: string) => {
    const { waitingList } = await world.app();
    await expect(waitingList.getByRole('link').filter({ hasText: title })).toContainText(name);
  },
);

Then(
  'the list of what waits names no repository for {string}',
  async (world: TFlowWorld, title: string) => {
    const { waitingList } = await world.app();
    const line = waitingList.getByRole('link').filter({ hasText: title });
    await expect(line).toBeVisible();
    await expect(line).not.toContainText('quietloop/');
  },
);

When('the human opens the details of {string}', async (world: TFlowWorld, title: string) => {
  await (await world.app()).openWork({ id: world.work.called(title) }, 'details');
});

Then(
  'the details say that its repository is {string}, in the folder {string}',
  async (world: TFlowWorld, name: string, folder: string) => {
    const fact = (await world.app()).work.fact('Repository');
    await expect(fact).toContainText(name);
    await expect(fact).toContainText(await directoryOf(world, folder));
  },
);

/** Every one that is offered, in its order. */
Then(
  'the form offers these repositories, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const { repositories } = (await world.app()).addWork;
    await expect(repositories).toHaveText(table.raw().flat());
  },
);

// The question of trust, where there is a board to go on with meanwhile

Given('the human left/leaves the question of trust for later', async (world: TFlowWorld) => {
  await (await world.app()).trustLater.click();
});

Then('the question of trust is shut', async (world: TFlowWorld) => {
  const { attention, trustQuestion } = await world.app();
  await expect(attention).toBeVisible();
  await expect(trustQuestion).toHaveCount(0);
});
