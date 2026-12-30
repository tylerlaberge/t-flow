import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { RecordedBoard } from '@t-flow/testing/project/recorded-board';
import type { AgentPermissions } from '@t-flow/testing/project/temp-project';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { callerWith } from '../access/callers.js';

// The settings of the human, and the words that some of them need as well. A slash between two words offers a
// choice in a step, unless there is a backslash before it.

const PERMISSIONS: readonly string[] = [
  'auto',
  'accept-edits',
  'ask',
  'bypass',
] satisfies AgentPermissions[];

const arePermissions = (word: string): word is AgentPermissions => PERMISSIONS.includes(word);

Given('the settings give agents the permissions {string}', (world: TFlowWorld, word: string) => {
  if (!arePermissions(word)) throw new Error(`There are no permissions "${word}".`);
  world.startsWith({ permissions: word });
});

Given('the human types {string} at each start of T-Flow', (world: TFlowWorld, flag: string) => {
  if (flag !== '--allow-bypass') throw new Error(`No step knows how "${flag}" is typed.`);
  world.startsWith({ allowBypass: true });
});

Given(
  'the human started T-Flow with "--allow-bypass", and stopped it',
  async (world: TFlowWorld) => {
    world.startsWith({ allowBypass: true });
    const { server } = await world.tFlow();
    await server.stop();
  },
);

Given(
  'the settings name puppets for agents, and the environment does not let them in',
  (world: TFlowWorld) => {
    world.startsWith({ runtime: 'puppet', puppetsLetIn: false });
  },
);

Given('the environment does not let puppets in', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect(project.environment.T_FLOW_PUPPET).toBeUndefined();
});

Given(
  'an earlier version of T-Flow was trusted here, and read {string} for its agents in ".t-flow\\/settings.yaml"',
  async (world: TFlowWorld, setting: string) => {
    world.startsWith({ fromBefore: true, puppetsLetIn: false });
    const { project } = await world.repository();
    await (await RecordedBoard.read('switchyard')).leaveIn(project, { trust: 'given' });
    await project.write('.t-flow/settings.yaml', `agents:\n  ${setting}\n`);
    expect(await project.home.exists()).toBe(false);
  },
);

// The file

Given('there is no settings file', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.deleteSettings();
});

Given(
  'the settings file is a link to another file, which says:',
  async (world: TFlowWorld, text: DocString) => {
    const { project } = await world.repository();
    await project.deleteSettings();
    await writeFile(project.outside('kept.yaml'), `${text}\n`);
    await symlink(project.outside('kept.yaml'), project.settingsPath);
  },
);

Given('the settings file says "ask", and nobody may read it', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.writeSettings('agents:\n  permissions: ask\n');
  await chmod(project.settingsPath, 0o000);
});

Given('the settings file is a link that leads nowhere', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.deleteSettings();
  await symlink(project.outside('moved-away.yaml'), project.settingsPath);
});

Given('the settings file is a folder', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.deleteSettings();
  await mkdir(project.settingsPath);
});

// What is in force

Then(
  'T-Flow says that agents have the permissions {string}',
  async (world: TFlowWorld, permissions: string) => {
    const { api } = await world.tFlow();
    expect((await api.project()).permissions).toBe(permissions);
  },
);

/** Each check by the word that T-Flow has for it. */
async function checksOf(world: TFlowWorld): Promise<Record<string, string>[]> {
  const { api } = await world.tFlow();
  return (await api.project()).checks.map(({ id, ok, text }) => ({
    check: id,
    'is well': ok ? 'yes' : 'no',
    'what it says': text,
  }));
}

Then('T-Flow says of its checks, among others:', async (world: TFlowWorld, table: DataTable) => {
  expect(await checksOf(world)).toEqual(expect.arrayContaining(table.hashes()));
});

Then('T-Flow says of its checks, in this order:', async (world: TFlowWorld, table: DataTable) => {
  expect(await checksOf(world)).toEqual(table.hashes());
});

// Puppets where there are none

const asIfThereWerePuppets = async (world: TFlowWorld, path: string, sent: object) => {
  const { server } = await world.tFlow();
  await world.request.send((await callerWith(world, server.key)).post(path, sent));
};

When(
  'a caller with the key has an agent run a command, as if there were puppets',
  (world: TFlowWorld) =>
    asIfThereWerePuppets(world, '/puppet/agents/any-work/acts', { act: 'shell', command: 'true' }),
);

When(
  'a caller with the key says how much of the Claude plan is used, as if there were puppets',
  (world: TFlowWorld) => asIfThereWerePuppets(world, '/puppet/plan', { usage: null }),
);
