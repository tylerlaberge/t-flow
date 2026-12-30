import { chmod, stat, symlink, writeFile } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';

// Who may use what is in the home folder, by the modes that the system has for its files. `.` is the folder.

Given('the home folder has the modes:', async (world: TFlowWorld, table: DataTable) => {
  const { project } = await world.repository();
  const modes = table.rowsHash();
  for (const [name, mode] of Object.entries(modes)) {
    await chmod(project.home.path(name), Number.parseInt(mode, 8));
  }
  expect(await project.home.modes()).toEqual(modes);
});

Then(
  'the home folder has the modes, among others:',
  async (world: TFlowWorld, table: DataTable) => {
    const { project } = await world.repository();
    expect(await project.home.modes()).toMatchObject(table.rowsHash());
  },
);

const KEPT = 'settings-of-mine.yaml';

Given(
  'the settings file is a link to another file, which everybody may read',
  async (world: TFlowWorld) => {
    const { project } = await world.repository();
    await writeFile(project.outside(KEPT), 'agents:\n  runtime: puppet\n');
    await chmod(project.outside(KEPT), 0o644);
    await project.deleteSettings();
    await symlink(project.outside(KEPT), project.settingsPath);
  },
);

Then('everybody may still read that other file', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect(((await stat(project.outside(KEPT))).mode & 0o777).toString(8)).toBe('644');
});
