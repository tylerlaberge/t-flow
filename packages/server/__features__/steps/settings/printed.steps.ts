import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// What `t-flow settings` prints: every setting as it holds, whether the file names it or not.

/** The last time that a scenario had the settings printed. */
class Printed {
  exitCode = Number.NaN;
  stdout = '';
  stderr = '';

  constructor(private readonly world: TFlowWorld) {}

  async print(): Promise<void> {
    const { cli } = await this.world.repository();
    const { exitCode, stdout, stderr } = await cli.run('settings');
    Object.assign(this, { exitCode, stdout, stderr });
  }
}

Given('the settings file says:', async (world: TFlowWorld, written: DocString) => {
  const { project } = await world.repository();
  await project.writeSettings(`${written}\n`);
});

When('the human has the settings printed', (world: TFlowWorld) => world.its(Printed).print());

/** Each is a line of its own. */
Then('one of the settings is {string}', (world: TFlowWorld, line: string) => {
  const { exitCode, stdout } = world.its(Printed);
  expect(exitCode).toBe(0);
  expect(stdout.split('\n')).toContain(line);
});

/** Nothing is printed of the settings then. */
Then('that fails, and the problem is with {string}', (world: TFlowWorld, setting: string) => {
  const { exitCode, stdout, stderr } = world.its(Printed);
  expect(exitCode).toBe(1);
  expect(stdout).toBe('');
  expect(stderr).toContain(setting);
});
