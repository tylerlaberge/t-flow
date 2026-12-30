import { NewCopy } from '@t-flow/testing/features/new-copy';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { OnTheDisk } from '../repositories/on-the-disk.js';

// A new copy of quietloop/switchyard: how it differs from the one that the human had, what T-Flow asks about
// it, and what the human answers. The usual way to it is with the shared steps.

/** The repository of somebody else, who can have it name any remote. */
class Stranger {
  private made: TempProject | null = null;

  constructor(private readonly world: TFlowWorld) {}

  async startsTFlowIn(folder: string, remote: string): Promise<void> {
    const { project, server } = await this.world.repository();
    this.made = await project.another(folder);
    await this.made.git('remote', 'set-url', 'origin', remote);
    await server.stop();
    await server.startAndAskIn(this.made);
  }

  get project(): TempProject {
    if (this.made === null) throw new Error('No step before this one starts T-Flow in it.');
    return this.made;
  }
}

Given('the human deleted their copy', (world: TFlowWorld) => world.its(NewCopy).firstIsDeleted());

Given('the human cloned it again into {string}', (world: TFlowWorld, folder: string) =>
  world.its(NewCopy).isClonedInto(folder),
);

Given(
  "T-Flow is/was started in a stranger's repository {string}, whose remote is {string}",
  (world: TFlowWorld, folder: string, remote: string) =>
    world.its(Stranger).startsTFlowIn(folder, remote),
);

Then("the stranger's repository has no worktrees", async (world: TFlowWorld) => {
  expect(await world.its(Stranger).project.worktrees()).toEqual([]);
});

Given(
  'the human cloned quietloop\\/switchyard a second time into {string}, and kept the first',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.tFlow();
    await world.its(NewCopy).isClonedInto(folder);
    expect(await project.exists('.git')).toBe(true);
  },
);

Given(
  'the remote of the new copy is {string}, where it was {string}',
  async (world: TFlowWorld, address: string, before: string) => {
    const { project } = world.its(NewCopy);
    expect(await project.git('remote', 'get-url', 'origin')).toBe(before);
    await project.git('remote', 'set-url', 'origin', address);
  },
);

Given('the new copy has no remote', async (world: TFlowWorld) => {
  const { project } = world.its(NewCopy);
  await project.git('remote', 'remove', 'origin');
  expect(await project.git('remote')).toBe('');
});

Given(
  'the remote of quietloop\\/switchyard was taken away, and T-Flow restarted',
  async (world: TFlowWorld) => {
    const { project, server } = await world.tFlow();
    await project.git('remote', 'remove', 'origin');
    await server.restart();
  },
);

When('T-Flow is/was started in the new copy', (world: TFlowWorld) =>
  world.its(NewCopy).tFlowStartsThere(),
);

/** `trust` as T-Flow says it of the repository that it was started in. */
async function askedOf(world: TFlowWorld) {
  const api = await world.its(NewCopy).api();
  return (await api.project()).trust;
}

/** All that the question says of the one that the human may have had. */
Then(
  'T-Flow asks whether the new copy is this repository of the board:',
  async (world: TFlowWorld, table: DataTable) => {
    const { knownAs, isGiven } = await askedOf(world);
    const folderOf = await world.its(OnTheDisk).namer();
    expect(isGiven).toBe(false);
    expect({
      'its id': knownAs?.id,
      'its name': knownAs?.name,
      'the folder it was in': folderOf(knownAs?.directory ?? ''),
      'its unfinished work': `${knownAs?.unfinished}`,
    }).toEqual(table.rowsHash());
  },
);

Then(
  'T-Flow asks whether the new copy is {string} of the board',
  async (world: TFlowWorld, id: string) => {
    expect(await askedOf(world)).toMatchObject({ isGiven: false, knownAs: { id } });
  },
);

/** It is not trusted, and T-Flow does not say of any other of the board that this may be it. */
async function asksOnlyForTrust(world: TFlowWorld): Promise<void> {
  const { isGiven, knownAs } = await askedOf(world);
  expect({ isGiven, knownAs }).toEqual({ isGiven: false, knownAs: undefined });
}

Then(
  'T-Flow asks whether the human trusts the new copy, and names no repository that it may be',
  asksOnlyForTrust,
);

Then(
  'T-Flow asks whether the human trusts the repository there, and names no other that it may be',
  asksOnlyForTrust,
);

When('the human trusts the repository there', async (world: TFlowWorld) => {
  const api = await world.its(NewCopy).api();
  await world.request.send(api.trust());
});

Then('the new copy is not trusted', async (world: TFlowWorld) => {
  expect((await askedOf(world)).isGiven).toBe(false);
});

When('the human adds work in the new copy', async (world: TFlowWorld) => {
  const api = await world.its(NewCopy).api();
  await world.request.send(api.addWork({ description: 'Hello' }));
});

/** An answer that the app never offers, since T-Flow did not name that one. */
When(
  'the human says that the new copy is {string} of the board',
  async (world: TFlowWorld, id: string) => {
    const api = await world.its(NewCopy).api();
    await world.request.send(api.trust(id));
  },
);
