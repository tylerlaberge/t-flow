import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { test as base, describe, expect } from 'vitest';
import { FlowsFile } from '../../src/flows/flows-file.js';
import { FlowsReader } from '../../src/flows/flows-reader.js';
import { HomeFolder } from '../../src/server/home-folder.js';
import { TFlowFolder } from '../../src/server/t-flow-folder.js';
import { FilesFromBefore } from '../../src/upgrade/files-from-before.js';

const FLOWS = '# Ask Dana first.\nflows: {}\n';
const flow = (id: string, name: string, step = 'Fix it') =>
  `  ${id}:\n    name: ${name}\n    stages:\n      - name: Fix\n        steps:\n          - name: ${step}\n            by: agent\n            guidance: Fix it.\n`;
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
    return FilesFromBefore.find(this.folder, this.home, wereTrusted, true);
  }

  /** Finds and copies, and gives what is in the home folder then. */
  async bring(wereTrusted = true): Promise<string[]> {
    await (await this.find(wereTrusted)).copy();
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

    await found.copy();

    expect(found.settingsText).toBe(SETTINGS);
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

    await found.copy();

    expect(found.settingsText).toBeNull();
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

describe('flows in such a checkout, when the home folder has flows already', () => {
  /** Adds the flows of the checkout to those of the home folder, which are read again afterwards. */
  async function add(places: Places, mine: string, theirs: string) {
    await writeFile(places.home.flowsFile, mine);
    await writeFile(places.inCheckout('flows.yaml'), theirs);
    const found = await places.find();
    const name = places.home.named('flows.yaml');
    const flows = new FlowsFile(places.home.flowsFile, name, new FlowsReader(name));
    flows.load();
    await found.copy();
    found.addTo(flows, { name: 'quietloop/ledger', folder: 'ledger' });
    return { lines: found.lines, flows: flows.current().flows.map(({ id, name }) => [id, name]) };
  }

  test('are added to them: a taken id gets a number, and the name says where it is from', async ({
    places,
  }) => {
    const mine = `# Mine.\nflows:\n${flow('quick', 'Quick fix')}`;
    const theirs = `flows:\n${flow('quick', 'Quick fix', 'Fix the entry')}${flow('close', 'Close')}`;

    const { lines, flows } = await add(places, mine, theirs);

    expect(flows).toEqual([
      ['quick', 'Quick fix'],
      ['quick-2', 'Quick fix (ledger)'],
      ['close', 'Close'],
    ]);
    expect(lines).toEqual([
      'Added the flows of .t-flow/flows.yaml to ~/.t-flow/flows.yaml, for quietloop/ledger alone: Quick fix (ledger), Close.',
    ]);
    expect((await readFile(places.home.flowsFile, 'utf8')).startsWith(mine.trimEnd())).toBe(true);
  });

  test('are not added twice, though the start was cut off after it had added them', async ({
    places,
  }) => {
    const theirs = `flows:\n${flow('quick', 'Quick fix', 'Fix the entry')}${flow('close', 'Close')}`;
    await add(places, `flows:\n${flow('quick', 'Quick fix')}`, theirs);

    const again = await add(places, await readFile(places.home.flowsFile, 'utf8'), theirs);

    expect(again.flows.map(([id]) => id)).toEqual(['quick', 'quick-2', 'close']);
  });

  test('are left to the developer where they cannot be written, who is told which to copy', async ({
    places,
  }) => {
    await writeFile(places.home.flowsFile, `flows:\n${flow('quick', 'Quick fix')}`);
    await writeFile(
      places.inCheckout('flows.yaml'),
      `flows:\n${flow('spike', 'Spike')}${flow('close', 'Close')}`,
    );
    const found = await places.find();
    const takeIn = () => [
      { name: 'Spike', isForItAlone: true },
      { name: 'Close', why: 'EACCES: permission denied' },
    ];

    found.addTo({ takeIn }, { name: 'quietloop/ledger', folder: 'ledger' });

    expect(found.lines).toEqual([
      'Added the flows of .t-flow/flows.yaml to ~/.t-flow/flows.yaml, for quietloop/ledger alone: Spike.',
      'Could not add "Close" of .t-flow/flows.yaml to ~/.t-flow/flows.yaml: EACCES: permission denied. Copy it there by hand.',
    ]);
  });

  test('are left out, and it is said, when the file they are in is not valid', async ({
    places,
  }) => {
    const { lines, flows } = await add(
      places,
      `flows:\n${flow('quick', 'Quick fix')}`,
      'flows: 1\n',
    );

    expect(flows).toEqual([['quick', 'Quick fix']]);
    expect(lines).toEqual([expect.stringContaining('one of the two is not valid')]);
  });
});

describe('flows and settings in the checkout of a repository that was not', () => {
  test('stay where they are, and are said not to be read', async ({ places }) => {
    await writeFile(places.inCheckout('flows.yaml'), FLOWS);
    await writeFile(places.inCheckout('settings.yaml'), 'agents:\n  permissions: bypass\n');
    const found = await places.find(false);

    expect(await places.bring(false)).toEqual([]);
    expect(found.settingsText).toBeNull();
    expect(found.lines).toEqual([
      'T-Flow does not read .t-flow/flows.yaml: your flows go in ~/.t-flow/flows.yaml, which is not there yet',
      'T-Flow does not read .t-flow/settings.yaml: your settings go in ~/.t-flow/settings.yaml, which is not there yet',
    ]);
  });

  test('are told of with where yours are, when you have some', async ({ places }) => {
    await writeFile(places.home.flowsFile, FLOWS);
    await writeFile(places.home.settingsFile, SETTINGS);
    await writeFile(places.inCheckout('flows.yaml'), FLOWS);
    await writeFile(places.inCheckout('settings.yaml'), SETTINGS);

    expect((await places.find(false)).lines).toEqual([
      'T-Flow does not read .t-flow/flows.yaml: your flows are in ~/.t-flow/flows.yaml',
      'T-Flow does not read .t-flow/settings.yaml: your settings are in ~/.t-flow/settings.yaml',
    ]);
  });
});

describe('settings of a repository that was trusted, when T-Flow runs already', () => {
  test('are not taken, and it is said how to have them after all', async ({ places }) => {
    await writeFile(places.inCheckout('flows.yaml'), FLOWS);
    await writeFile(places.inCheckout('settings.yaml'), SETTINGS);

    const found = await FilesFromBefore.find(places.folder, places.home, true, false);
    await found.copy();

    expect(await readdir(places.home.path)).toEqual(['flows.yaml']);
    expect(found.lines).toEqual([
      'Copied .t-flow/flows.yaml to ~/.t-flow: T-Flow reads it there now.',
      'T-Flow does not read .t-flow/settings.yaml, since it runs already, on the settings it was started with. To have these, copy the file to ~/.t-flow/settings.yaml, then stop T-Flow and start it again.',
    ]);
  });

  test('are only said not to be read when you have settings', async ({ places }) => {
    await writeFile(places.home.settingsFile, SETTINGS);
    await writeFile(places.inCheckout('settings.yaml'), 'agents:\n  limit: 9\n');

    const found = await FilesFromBefore.find(places.folder, places.home, true, false);

    expect(found.lines).toEqual([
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
