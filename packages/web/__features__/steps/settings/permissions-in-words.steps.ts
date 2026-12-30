import type { AgentPermissions } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { PermissionsReading } from '../../../src/stores/project/permissions-reading';

// What the app has to say of each setting of the permissions, in no browser. How the status bar draws it is with
// the features about permissions.

const SETTINGS: readonly AgentPermissions[] = ['auto', 'accept-edits', 'ask', 'bypass'];

/** What the app tells of the setting that a scenario is about. */
class Told {
  reading: PermissionsReading | null = null;

  get now(): PermissionsReading {
    if (this.reading === null) throw new Error('No step before this one names a setting.');
    return this.reading;
  }
}

When('the app tells of the permissions {string}', (world: TFlowWorld, name: string) => {
  const setting = SETTINGS.find((one) => one === name);
  if (setting === undefined) throw new Error(`No setting is called "${name}".`);
  world.its(Told).reading = new PermissionsReading(setting);
});

Then(
  'it calls them {string}, and says {string}',
  (world: TFlowWorld, name: string, words: string) => {
    expect(world.its(Told).now).toMatchObject({ name, inWords: words });
  },
);

Then('it warns with that', (world: TFlowWorld) => {
  expect(world.its(Told).now.isWarning).toBe(true);
});

Then('it does not warn with that', (world: TFlowWorld) => {
  expect(world.its(Told).now.isWarning).toBe(false);
});
