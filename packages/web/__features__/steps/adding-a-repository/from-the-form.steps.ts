import { dirname } from 'node:path';
import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { RepositoryFolders } from '../adding-work/repository-folders';

// The question for the folder of a repository, which the Add work form opens, in the browser. A folder is
// named from the one that all repositories of a scenario are in.

const questionOf = async (world: TFlowWorld) => (await world.app()).addRepository;

/** The path of a folder beside quietloop/switchyard, whether there is a repository in it or not. */
async function pathOf(world: TFlowWorld, folder: string): Promise<string> {
  const { project } = await world.repository();
  return world.its(PlainFolders).paths.get(folder) ?? project.outside(folder);
}

/** The folders of a scenario that are in no repository, each by the name that its steps use. */
class PlainFolders {
  readonly paths = new Map<string, string>();
}

Given(
  'a folder {string} beside "switchyard", which is in no repository',
  async (world: TFlowWorld, name: string) => {
    const { project } = await world.repository();
    const { directory } = await project.folderOfNoRepository();
    world.its(PlainFolders).paths.set(name, directory);
  },
);

Then('the form has the button {string}', async (world: TFlowWorld, name: string) => {
  const { dialog } = (await world.app()).addWork;
  await expect(dialog.getByRole('button', { name, exact: true })).toBeVisible();
});

// What is asked

Then(
  'the human is asked for a folder, and the one that {string} is in is filled in, with a slash after it',
  async (world: TFlowWorld, folder: string) => {
    const { directory } = await world.its(RepositoryFolders).of(folder);
    await expect((await questionOf(world)).folder).toHaveValue(`${dirname(directory)}/`);
  },
);

Then('the cursor is in the box for the folder', async (world: TFlowWorld) => {
  await expect((await questionOf(world)).folder).toBeFocused();
});

Then('under that box it says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await questionOf(world)).dialog).toContainText(words);
});

Then('the human is asked for no folder any more', async (world: TFlowWorld) => {
  await expect((await questionOf(world)).dialog).toBeHidden();
});

// What the human answers

When(
  'the human adds/added the repository in {string} from the form',
  async (world: TFlowWorld, folder: string) => {
    const { addRepository, addWork } = await world.app();
    await addWork.addRepository.click();
    await addRepository.open(await pathOf(world, folder));
  },
);

When(
  'the human gives the folder {string} in its place',
  async (world: TFlowWorld, folder: string) => {
    await (await questionOf(world)).open(await pathOf(world, folder));
  },
);

When(
  'the human presses {string} where they are asked for the folder',
  async (world: TFlowWorld, name: string) => {
    const { dialog } = await questionOf(world);
    await dialog.getByRole('button', { name, exact: true }).click();
  },
);

// What comes of it

/** `{folder}` stands for its whole path. */
Then(
  'the folder {string} is not taken: {string}',
  async (world: TFlowWorld, folder: string, why: string) => {
    const words = why.replace('{folder}', await pathOf(world, folder));
    await expect((await questionOf(world)).problem).toContainText(words);
  },
);

Then('the folder {string} is still in the box', async (world: TFlowWorld, folder: string) => {
  await expect((await questionOf(world)).folder).toHaveValue(await pathOf(world, folder));
});

Then(
  'the question of trust is about {string}, in the folder {string}',
  async (world: TFlowWorld, name: string, folder: string) => {
    const { directory } = await world.its(RepositoryFolders).of(folder);
    const words = `Agents will work in ${name}, at ${directory}, as`;
    await expect((await world.app()).trustQuestion).toContainText(words);
  },
);
