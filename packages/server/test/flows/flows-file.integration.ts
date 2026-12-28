import { chmod, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { flowIsFor } from '@t-flow/contract';
import { test as base, describe, expect } from 'vitest';
import { FlowsFile } from '../../src/flows/flows-file.js';
import { FlowsReader } from '../../src/flows/flows-reader.js';
import { LoneFlow } from '../../src/flows/lone-flow.js';

const SPIKE = `flows:
  spike:
    name: Spike
    stages:
      - name: Try it
        steps:
          - { by: agent, name: Try it, guidance: Try the quickest thing. }
`;

function spike(): LoneFlow {
  const reading = LoneFlow.read(SPIKE);
  if (!reading.valid) throw new Error('The flow of these tests did not read.');
  return reading.flow;
}

/** A flows file on disk, in a folder of its own. */
const test = base.extend<{ folder: string; path: string; file: FlowsFile }>({
  folder: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-flows-'));
    await use(folder);
    await rm(folder, { recursive: true, force: true });
  },
  path: async ({ folder }, use) => use(join(folder, 'flows.yaml')),
  file: async ({ path }, use) => {
    const name = '.t-flow/flows.yaml';
    await use(new FlowsFile(path, name, new FlowsReader(name)));
  },
});

describe('a link that leads nowhere in the place of the file', () => {
  test('is a problem, and not taken for having no flows', async ({ folder, path, file }) => {
    await symlink(join(folder, 'moved-away.yaml'), path);

    expect(() => file.load()).toThrow('It is a link that leads nowhere');
  });
});

describe('writing a flow into the file', () => {
  test('leaves nothing else in the folder, and the file as open to others as it was', async ({
    folder,
    path,
    file,
  }) => {
    await writeFile(path, SPIKE);
    await chmod(path, 0o640);

    file.add(spike());

    expect(await readdir(folder)).toEqual(['flows.yaml']);
    expect((await stat(path)).mode & 0o777).toBe(0o640);
  });

  test('replaces a link that stands in its place, and writes nothing where it leads', async ({
    folder,
    path,
    file,
  }) => {
    const elsewhere = join(folder, 'elsewhere.yaml');
    await writeFile(elsewhere, SPIKE);
    await symlink(elsewhere, path);

    file.add(spike());

    expect(await readFile(elsewhere, 'utf8')).toBe(SPIKE);
    expect(file.current().flows.map((flow) => flow.id)).toEqual(['spike', 'spike-2']);
  });

  test('goes after the others when its id is a number, and does not become the default', async ({
    path,
    file,
  }) => {
    await writeFile(path, SPIKE);
    const reading = LoneFlow.read(SPIKE.replace('name: Spike', 'name: "404"'));
    if (!reading.valid) throw new Error('The flow of this test did not read.');

    const added = file.add(reading.flow);

    expect(added).toMatchObject({ id: '404', default: false });
    expect(file.current().flows.map((flow) => [flow.id, flow.default])).toEqual([
      ['spike', true],
      ['404', false],
    ]);
  });

  test('two that come at once are both there', async ({ file }) => {
    await Promise.all([spike(), spike()].map(async (flow) => file.add(flow)));

    expect(file.current().flows.map((flow) => flow.id)).toEqual(['spike', 'spike-2']);
  });
});

describe('a file that is there and cannot be read', () => {
  test('is a problem, and not a repository with no flows', async ({ path, file }) => {
    await writeFile(path, SPIKE);
    expect(file.current().flows).toHaveLength(1);
    await rm(path);
    await symlink(path, path);

    const { flows, problem } = file.current();

    expect(problem?.message).toBe('.t-flow/flows.yaml cannot be read.');
    expect(flows).toHaveLength(1);
  });
});

describe('the flows that one repository had for itself', () => {
  test('come along whatever their ids are, a number too', async ({ path, file }) => {
    await writeFile(path, SPIKE);
    const theirs = SPIKE.replace('spike:', '404:').replace('Spike', 'Not found');

    const added = file.takeIn(theirs, { name: 'quietloop/ledger', folder: 'ledger' });

    expect(added).toEqual([{ name: 'Not found', isForItAlone: true }]);
    expect(file.current().flows.map((flow) => flow.id)).toEqual(['spike', '404']);
  });

  test('are told one by one where they cannot be written: nothing here throws', async ({
    folder,
    path,
    file,
  }) => {
    await writeFile(path, SPIKE);
    const theirs = `${SPIKE.replace('Spike', 'One')}${SPIKE.replace('flows:\n', '')
      .replace('spike:', 'two:')
      .replace('Spike', 'Two')}`;
    await chmod(folder, 0o500);

    let added: ReturnType<FlowsFile['takeIn']>;
    try {
      added = file.takeIn(theirs, { name: 'quietloop/ledger', folder: 'ledger' });
    } finally {
      await chmod(folder, 0o700);
    }

    expect(added).toEqual([
      { name: 'One (ledger)', why: expect.stringContaining('EACCES') },
      { name: 'Two', why: expect.stringContaining('EACCES') },
    ]);
    expect(await readFile(path, 'utf8')).toBe(SPIKE);
  });

  test('are for it from then on, whatever it is called: T-Flow takes the names it gives itself', async ({
    path,
    file,
  }) => {
    for (const name of [
      'quietloop/ledger',
      '~dana/ledger',
      '../ledger',
      'quietloop/old.git',
      'old.git',
      'my:books',
      ' my books ',
      '2048',
      'null',
      '[books], or # not',
      'books\nrepositories: []',
      'books\u2028of dana',
      'a long name '.repeat(30),
    ]) {
      await writeFile(path, SPIKE);
      const theirs = SPIKE.replace('spike:', 'close:').replace('Spike', 'Close the month');

      const added = file.takeIn(theirs, { name, folder: 'ledger' });

      expect([name, added]).toEqual([name, [{ name: 'Close the month', isForItAlone: true }]]);
      const flows = file.current().flows;
      const isFor = (repository: string) => flows.map((flow) => flowIsFor(flow, repository));
      expect([name, ...isFor(name)]).toEqual([name, true, true]);
      expect(isFor('quietloop/switchyard')).toEqual([true, false]);
    }
  });
});
