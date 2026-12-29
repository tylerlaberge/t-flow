import { join } from 'node:path';
import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { RepositoryFolders } from './repository-folders';

// The link in the Add work form, and the repository that the work goes to for it.

const formOf = async (world: TFlowWorld) => (await world.app()).addWork;

When('the human gives/gave the link {string}', async (world: TFlowWorld, link: string) => {
  await (await formOf(world)).link.fill(link);
});

Then('the box for the link says {string}', async (world: TFlowWorld, link: string) => {
  await expect((await formOf(world)).link).toHaveValue(link);
});

Then(
  'the form shows the link {string}, and {string} beside it',
  async (world: TFlowWorld, name: string, place: string) => {
    const { preview } = await formOf(world);
    await expect(preview.getByRole('paragraph').first()).toHaveText(`${name}${place}`);
  },
);

Then(
  'the form shows the link {string}, and nothing beside it',
  async (world: TFlowWorld, name: string) => {
    const { preview } = await formOf(world);
    await expect(preview.getByRole('paragraph').first()).toHaveText(name);
  },
);

Then('the form says under the link {string}', async (world: TFlowWorld, words: string) => {
  const { preview } = await formOf(world);
  await expect(preview.getByRole('paragraph').last()).toHaveText(words);
});

Then(
  'the form says that the link will not do: {string}',
  async (world: TFlowWorld, words: string) => {
    await expect((await formOf(world)).linkProblem).toHaveText(words);
  },
);

// The repository

When('the human picks/picked the repository {string}', async (world: TFlowWorld, name: string) => {
  await (await formOf(world)).repository.selectOption(name);
});

Then('the form has {string} for the repository', async (world: TFlowWorld, name: string) => {
  await expect((await formOf(world)).pickedRepository).toHaveText(name);
});

Then(
  'the form notes about the repository of the link {string}',
  async (world: TFlowWorld, words: string) => {
    const { linkIsElsewhere } = await formOf(world);
    await expect(linkIsElsewhere.getByRole('paragraph')).toHaveText(words);
  },
);

Then(
  'the form notes about the repository of the link {string}, with the folder of quietloop\\/ledger for {word}',
  async (world: TFlowWorld, words: string, sign: string) => {
    const { directory } = await world.its(RepositoryFolders).of('ledger');
    const { linkIsElsewhere } = await formOf(world);
    await expect(linkIsElsewhere.getByRole('paragraph')).toHaveText(words.replace(sign, directory));
  },
);

Then('the form has no note about the repository of the link', async (world: TFlowWorld) => {
  await expect((await formOf(world)).linkIsElsewhere).toBeHidden();
});

// What the form offers to do about it

Then('the button {string} is beside the note', async (world: TFlowWorld, button: string) => {
  await expect((await formOf(world)).putRight).toHaveText(button);
});

When(
  'the human presses/pressed {string} beside the note',
  async (world: TFlowWorld, button: string) => {
    const { linkIsElsewhere } = await formOf(world);
    await linkIsElsewhere.getByRole('button', { name: button, exact: true }).click();
  },
);

When(
  'the human presses {string} beside the note, and trusts the repository',
  async (world: TFlowWorld, button: string) => {
    const app = await world.app();
    const { linkIsElsewhere } = app.addWork;
    await linkIsElsewhere.getByRole('button', { name: button, exact: true }).click();
    await app.trustButton.click();
  },
);

Then(
  'the human is asked for the folder of a repository, and {string} beside {string} is filled in',
  async (world: TFlowWorld, folder: string, beside: string) => {
    const { directory } = await world.its(RepositoryFolders).of(beside);
    const { addRepository } = await world.app();
    await expect(addRepository.folder).toHaveValue(join(directory, '..', folder));
  },
);

When(
  'the human adds/added the repository in the folder that is filled in, and trusts/trusted it',
  async (world: TFlowWorld) => {
    const app = await world.app();
    await app.addRepository.add.click();
    await app.trustButton.click();
  },
);

// The repositories, by their folders

Given(
  'quietloop\\/ledger is in the folder "ledger" beside "switchyard", and not on the board',
  async (world: TFlowWorld) => {
    await world.its(RepositoryFolders).makeLedger();
  },
);

Given(
  'quietloop\\/switchyard was cloned again to the folder {string}, which is on the board too',
  async (world: TFlowWorld, folder: string) => {
    await world.its(RepositoryFolders).cloneSwitchyardTo(folder);
  },
);

Given(
  'the branch {string} is checked out in {string}',
  async (world: TFlowWorld, branch: string, folder: string) => {
    const repository = await world.its(RepositoryFolders).of(folder);
    await repository.git('checkout', '--quiet', '-b', branch);
  },
);

Given(
  'there is a branch {string} in {string} already',
  async (world: TFlowWorld, branch: string, folder: string) => {
    const repository = await world.its(RepositoryFolders).of(folder);
    await repository.git('branch', branch);
  },
);

/** The worktrees that T-Flow made for work, as git lists them. */
Then(
  'there is/are {int} worktree(s) of {string}',
  async (world: TFlowWorld, count: number, folder: string) => {
    const repository = await world.its(RepositoryFolders).of(folder);
    expect(await repository.worktrees()).toHaveLength(count);
  },
);
