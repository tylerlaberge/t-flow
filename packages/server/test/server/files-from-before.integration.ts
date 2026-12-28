import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { test as base, describe, expect } from 'vitest';
import { FilesFromBefore } from '../../src/server/files-from-before.js';
import { HomeFolder } from '../../src/server/home-folder.js';
import { TFlowFolder } from '../../src/server/t-flow-folder.js';

const FLOWS = '# Ask Dana first.\nflows: {}\n';
const SETTINGS = 'agents:\n  limit: 2\n';

/** A checkout and a home folder, each with what a test puts there. */
class Places {
  readonly folder: TFlowFolder;
  readonly home: HomeFolder;

  constructor(private readonly disk: string) {
    this.folder = new TFlowFolder(join(disk, 'switchyard'));
    this.home = HomeFolder.of({}, join(disk, 'dana'));
  }

  inCheckout(file: string): string {
    return join(this.folder.path, file);
  }

  outside(file: string): string {
    return join(this.disk, file);
  }

  async find(wereTrusted = true): Promise<FilesFromBefore> {
    return FilesFromBefore.find(this.folder, this.home, wereTrusted);
  }

  /** Finds and brings, and gives what is in the home folder then. */
  async bring(wereTrusted = true): Promise<string[]> {
    await (await this.find(wereTrusted)).bring();
    return (await readdir(this.home.path)).sort();
  }
}

const test = base.extend<{ places: Places }>({
  places: async ({}, use) => {
    const disk = await mkdtemp(join(tmpdir(), 't-flow-before-'));
    const places = new Places(disk);
    await mkdir(places.folder.path, { recursive: true });
    await places.home.prepare();
    await use(places);
    await rm(disk, { recursive: true, force: true });
  },
});

describe('flows and settings in the checkout of a repository that was trusted with them', () => {
  test('come along, word for word, and the checkout keeps its own', async ({ places }) => {
    await writeFile(places.inCheckout('flows.yaml'), FLOWS);
    await writeFile(places.inCheckout('settings.yaml'), SETTINGS);
    const found = await places.find();

    await found.bring();

    expect(found.textOf('settings.yaml')).toBe(SETTINGS);
    expect(await readFile(places.home.flowsFile, 'utf8')).toBe(FLOWS);
    expect(await readFile(places.home.settingsFile, 'utf8')).toBe(SETTINGS);
    expect(await readFile(places.inCheckout('flows.yaml'), 'utf8')).toBe(FLOWS);
    expect(found.lines).toEqual([
      'Copied .t-flow/flows.yaml and .t-flow/settings.yaml to ~/.t-flow: T-Flow reads them there now.',
    ]);
  });

  test('take the place of nothing: what the home folder has stays, and only the other comes', async ({
    places,
  }) => {
    await writeFile(places.home.settingsFile, 'agents:\n  limit: 9\n');
    await writeFile(places.inCheckout('flows.yaml'), FLOWS);
    await writeFile(places.inCheckout('settings.yaml'), SETTINGS);
    const found = await places.find();

    await found.bring();

    expect(found.textOf('settings.yaml')).toBeNull();
    expect(await readFile(places.home.settingsFile, 'utf8')).toBe('agents:\n  limit: 9\n');
    expect(found.lines).toEqual([
      'Copied .t-flow/flows.yaml to ~/.t-flow: T-Flow reads it there now.',
      'T-Flow does not read .t-flow/settings.yaml: your settings are in ~/.t-flow/settings.yaml',
    ]);
  });

  test('are nothing to speak of where there are none', async ({ places }) => {
    const found = await places.find();

    expect(found.lines).toEqual([]);
    expect(await places.bring()).toEqual([]);
  });
});

describe('flows and settings in the checkout of a repository that was not', () => {
  test('stay where they are, and are said not to be read', async ({ places }) => {
    await writeFile(places.inCheckout('flows.yaml'), FLOWS);
    await writeFile(places.inCheckout('settings.yaml'), 'agents:\n  permissions: bypass\n');
    const found = await places.find(false);

    expect(await places.bring(false)).toEqual([]);
    expect(found.textOf('settings.yaml')).toBeNull();
    expect(found.lines).toEqual([
      'T-Flow does not read .t-flow/flows.yaml: your flows are in ~/.t-flow/flows.yaml',
      'T-Flow does not read .t-flow/settings.yaml: your settings are in ~/.t-flow/settings.yaml',
    ]);
  });
});

describe('what only looks like one of the files, though the repository was trusted', () => {
  test('is not followed when it is a link: what it leads to is not the repository’s', async ({
    places,
  }) => {
    await writeFile(places.outside('secret'), 'agents:\n  limit: 9\n');
    await symlink(places.outside('secret'), places.inCheckout('settings.yaml'));

    expect(await places.bring()).toEqual([]);
    expect((await places.find()).lines).toHaveLength(1);
  });

  test('is not waited for when it is a pipe, and not taken when it is a folder', async ({
    places,
  }) => {
    await promisify(execFile)('mkfifo', [places.inCheckout('flows.yaml')]);
    await mkdir(places.inCheckout('settings.yaml'));

    expect(await places.bring()).toEqual([]);
  });

  test('is not taken when it is larger than any such file', async ({ places }) => {
    await writeFile(places.inCheckout('flows.yaml'), `# ${'x'.repeat(1024 * 1024)}`);

    expect(await places.bring()).toEqual([]);
  });
});
