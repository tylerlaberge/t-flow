import { ApiClient } from '@t-flow/testing/api/api-client';
import type { Project } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Listening } from '../sessions/listening.js';
import { Commands } from '../starting/commands.js';
import { There } from '../starting/there.js';

// The human's word that they trust a repository, and what it holds for. A slash between two words offers
// a choice in a step, unless there is a backslash before it.

const NOT_TRUSTED_LINE =
  'This repository is not trusted yet: the app asks you before any agent runs in it.';

/** The repository with this name on GitHub, or else in this folder. */
async function idOf(world: TFlowWorld, name: string): Promise<string> {
  const { api } = await world.tFlow();
  const found = (await api.repositories()).find((repository) => repository.name === name);
  if (!found) throw new Error(`There is no repository "${name}" on the board.`);
  return found.id;
}

async function trusts(world: TFlowWorld, id: string): Promise<void> {
  const { api } = await world.tFlow();
  await world.request.send(api.in(id).trust());
}

const trustIn = async (world: TFlowWorld, id: string) => {
  const { api } = await world.tFlow();
  return (await api.in(id).project()).trust;
};

When('the human trusts the repository', async (world: TFlowWorld) => {
  await trusts(world, (await world.repository()).project.id);
});

When('the human trusts/trusted {string}', async (world: TFlowWorld, name: string) => {
  await trusts(world, await idOf(world, name));
});

Given('the human trusted the repository after T-Flow started', async (world: TFlowWorld) => {
  world.startsWith({ trusts: false });
  const { project } = await world.tFlow();
  await trusts(world, project.id);
  expect((await trustIn(world, project.id)).isGiven).toBe(true);
});

When(
  'a caller without the key says that the human trusts the repository',
  async (world: TFlowWorld) => {
    const { server, project } = await world.tFlow();
    const stranger = new ApiClient({ url: server.url, cookie: null });
    await world.request.send(stranger.in(project.id).trust());
  },
);

Given(
  'T-Flow refused to take the work {string} for that',
  async (world: TFlowWorld, description: string) => {
    const { api } = await world.tFlow();
    await world.request.send(api.addWork({ description }));
    expect(world.request.refusal).toMatchObject({ status: 403, code: 'not_trusted' });
  },
);

// How a repository stands

Then('quietloop\\/switchyard is not trusted', async (world: TFlowWorld) => {
  expect((await trustIn(world, 'switchyard')).isGiven).toBe(false);
});

Then('quietloop\\/ledger is not trusted', async (world: TFlowWorld) => {
  expect((await trustIn(world, 'ledger')).isGiven).toBe(false);
});

Then(
  'quietloop\\/switchyard is trusted, with nothing told of what it brings',
  async (world: TFlowWorld) => {
    expect(await trustIn(world, 'switchyard')).toEqual({ isGiven: true, brings: null });
  },
);

Then('the answer to the human says the same of the repository', async (world: TFlowWorld) => {
  expect(world.request.answer).toMatchObject({ trust: await trustIn(world, 'switchyard') });
});

Then('the app is told that the repository is trusted', async (world: TFlowWorld) => {
  const told = () => world.its(Listening).all('project');
  await expect.poll(told).toContainEqual(
    expect.objectContaining({
      trust: { isGiven: true, brings: null },
    } satisfies Partial<Project>),
  );
});

Then('both repositories are ready for agents', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const standings = (await api.repositories()).map(({ id, standing }) => [id, standing]);
  expect(Object.fromEntries(standings)).toEqual({ switchyard: 'ready', ledger: 'ready' });
  expect(standings).toHaveLength(2);
});

Then(
  'T-Flow printed that the repository is not trusted yet once in all, at its first start',
  async (world: TFlowWorld) => {
    const lines = (await world.tFlow()).server.output.split('\n');
    expect(lines.filter((line) => line === NOT_TRUSTED_LINE)).toHaveLength(1);
    expect(lines[0]).toBe(NOT_TRUSTED_LINE);
  },
);

// Other copies of it

Given(
  'every file in the folder of the repository was committed, those that git ignores too',
  async (world: TFlowWorld) => {
    await (await world.repository()).project.commitEverything();
  },
);

When(
  'the human types {string} in a clone of the repository',
  async (world: TFlowWorld, line: string) => {
    const { project } = await world.repository();
    await world.its(Commands).type(line, await project.clone());
  },
);

When(
  "the human types {string} in a copy of the repository's folder",
  async (world: TFlowWorld, line: string) => {
    const { project } = await world.repository();
    await world.its(Commands).type(line, await project.copy());
  },
);

Then('the clone is not trusted', async (world: TFlowWorld) => {
  expect((await trustIn(world, 'clone')).isGiven).toBe(false);
});

Then('the copy is not trusted', async (world: TFlowWorld) => {
  expect((await trustIn(world, 'copy')).isGiven).toBe(false);
});

When(
  'T-Flow is stopped, and started in another worktree of the repository',
  async (world: TFlowWorld) => {
    const { server, project } = await world.tFlow();
    await server.stop();
    await world.its(There).startIn(await project.checkOutBeside('beside'));
  },
);

Then('the repository is trusted there too', async (world: TFlowWorld) => {
  const { server, api } = world.its(There).tFlow;
  expect(server.openedIn).toBe('switchyard');
  expect((await api.project()).trust).toEqual({ isGiven: true, brings: null });
});
