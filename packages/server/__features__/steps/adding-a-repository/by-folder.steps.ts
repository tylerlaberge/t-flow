import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { stranger } from '../access/callers.js';
import { filledIn } from '../starting/filled-in.js';

// A repository that is put on the board from the app, by its folder. A slash between two words offers a
// choice in a step, unless there is a backslash before it.

/** The repositories that lie on the disk of the human, by their whole paths. */
class OnlyOnTheDisk {
  private readonly made = new Map<string, TempProject>();

  constructor(private readonly world: TFlowWorld) {}

  async make(folder: string): Promise<TempProject> {
    const { project } = await this.world.tFlow();
    const place = await filledIn(this.world, folder);
    const repository = await project.another(place.slice(project.outside('.').length + 1));
    expect(repository.directory).toBe(place);
    this.made.set(place, repository);
    return repository;
  }

  async in(folder: string): Promise<TempProject> {
    const found = this.made.get(await filledIn(this.world, folder));
    if (!found) throw new Error(`No step before this one makes a repository in ${folder}.`);
    return found;
  }
}

Given(
  'the repository quietloop\\/ledger in {string}, which T-Flow does not know',
  async (world: TFlowWorld, folder: string) => {
    await world.its(OnlyOnTheDisk).make(folder);
  },
);

Given('a folder {string} that is in no repository', async (world: TFlowWorld, folder: string) => {
  const { project } = await world.repository();
  const { directory } = await project.folderOfNoRepository();
  expect(directory).toBe(await filledIn(world, folder));
});

When('the human adds the repository in {string}', async (world: TFlowWorld, typed: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.openRepository(await filledIn(world, typed)));
});

Given(
  'the human added the repository in {string}, and trusts it',
  async (world: TFlowWorld, typed: string) => {
    const { api } = await world.tFlow();
    const { repository } = await api.openRepository(await filledIn(world, typed));
    if (repository === null) throw new Error(`T-Flow found no repository in ${typed}.`);
    await api.in(repository.id).trust();
  },
);

Given(
  'a repository that the human added by its folder {string} and trusts, with the remote {string}',
  async (world: TFlowWorld, folder: string, remote: string) => {
    const { api } = await world.tFlow();
    const repository = await world.its(OnlyOnTheDisk).make(`{beside}/${folder}`);
    await repository.git('remote', 'set-url', 'origin', remote);
    await api.openRepository(repository.directory);
    await api.in(repository.id).trust();
  },
);

When(
  'a caller without the key adds the repository in {string}',
  async (world: TFlowWorld, typed: string) => {
    const nobody = await stranger(world);
    await world.request.send(nobody.openRepository(await filledIn(world, typed)));
  },
);

/** All that it says of the repository. How it stands is one of "ready", "not trusted" and "not there". */
Then(
  'T-Flow answers that this is quietloop\\/ledger, with the id {string}, in {string}, and that it is {string}',
  async (world: TFlowWorld, id: string, folder: string, standing: string) => {
    const repository = {
      id,
      name: 'quietloop/ledger',
      directory: await filledIn(world, folder),
      standing: standing.replace(' ', '-'),
    };
    expect(world.request.answer).toEqual(expect.objectContaining({ repository }));
  },
);

Then('the repository in {string} has no worktrees', async (world: TFlowWorld, folder: string) => {
  expect(await (await world.its(OnlyOnTheDisk).in(folder)).worktrees()).toEqual([]);
});

/** Whole, and to the letter. */
Then('the refusal says just this: {string}', async (world: TFlowWorld, why: string) => {
  const { status, code, message } = world.request.refusal;
  expect(message).toBe(`${status} ${code}: ${await filledIn(world, why)}`);
});
