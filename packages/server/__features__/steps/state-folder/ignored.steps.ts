import { stat } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// The file by which git ignores what T-Flow puts in a checkout. A slash between two words offers a choice in a
// step, unless there is a backslash before it.

const IGNORE_FILE = '.t-flow/.gitignore';

const changedAt = async (world: TFlowWorld) => {
  const { project } = await world.repository();
  return (await stat(project.path(IGNORE_FILE))).mtimeMs;
};

/** When T-Flow last wrote that file. */
class Written {
  at = 0;
}

Given('T-Flow ran in the repository, and was stopped', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.stop();
  expect(server.running).toBe(false);
  world.its(Written).at = await changedAt(world);
});

When('T-Flow is started there again', async (world: TFlowWorld) => {
  await (await world.tFlow()).server.start();
});

Given('these files lie in the repository:', async (world: TFlowWorld, table: DataTable) => {
  const { project } = await world.repository();
  for (const [file = ''] of table.raw()) await project.write(file, 'Left here.\n');
});

Given('".t-flow\\/.gitignore" says nothing any more', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.write(IGNORE_FILE, '');
});

Then('".t-flow\\/.gitignore" was not written again', async (world: TFlowWorld) => {
  expect(world.its(Written).at).toBeGreaterThan(0);
  expect(await changedAt(world)).toBe(world.its(Written).at);
});

/** git ignores what a line names, whatever other lines there are. */
Then('".t-flow\\/.gitignore" has the line {string}', async (world: TFlowWorld, line: string) => {
  const { project } = await world.repository();
  expect((await project.read(IGNORE_FILE)).split('\n')).toContain(line);
});
