import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { HomeFolder } from '../../src/server/home-folder.js';
import { SettingsFile } from '../../src/settings/settings-file.js';

const test = base.extend<{ home: HomeFolder; disk: string }>({
  disk: async ({}, use) => {
    const disk = await mkdtemp(join(tmpdir(), 't-flow-settings-'));
    await use(disk);
    await rm(disk, { recursive: true, force: true });
  },
  home: async ({ disk }, use) => {
    const home = HomeFolder.of({}, disk);
    await mkdir(home.path);
    await use(home);
  },
});

const ASKS = 'agents:\n  limit: 1\n  permissions: ask\n';

describe('the settings in the home folder', () => {
  test('are the defaults where there is no file, and what the file says where there is', async ({
    home,
  }) => {
    const settings = new SettingsFile(home);
    expect((await settings.read()).agents).toMatchObject({ limit: 4, permissions: 'auto' });

    await writeFile(home.settingsFile, ASKS);

    expect((await settings.read()).agents).toMatchObject({ limit: 1, permissions: 'ask' });
  });

  test('are read through a link, as somebody has it who keeps such files together', async ({
    home,
    disk,
  }) => {
    await writeFile(join(disk, 'kept.yaml'), ASKS);
    await symlink(join(disk, 'kept.yaml'), home.settingsFile);

    expect((await new SettingsFile(home).read()).agents.permissions).toBe('ask');
  });

  // Taken for none, a file that says `ask` would leave agents to do what they like, without a word.
  test('are not taken for none when they cannot be read: nothing starts on others', async ({
    home,
    disk,
  }) => {
    const settings = new SettingsFile(home);
    await writeFile(home.settingsFile, ASKS);
    await chmod(home.settingsFile, 0o000);
    await expect(settings.read()).rejects.toThrow(/settings\.yaml cannot be read: .*EACCES/);

    await rm(home.settingsFile);
    await symlink(join(disk, 'moved-away.yaml'), home.settingsFile);
    await expect(settings.read()).rejects.toThrow(
      'settings.yaml cannot be read: it is a link that leads nowhere',
    );

    await rm(home.settingsFile);
    await mkdir(home.settingsFile);
    await expect(settings.read()).rejects.toThrow('settings.yaml cannot be read');
  });
});
