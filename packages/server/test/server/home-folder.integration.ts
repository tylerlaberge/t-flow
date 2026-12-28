import {
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { HomeFolder } from '../../src/server/home-folder.js';

/** A folder of the disk for each test, which holds a home and a repository. */
const test = base.extend<{ disk: string }>({
  disk: async ({}, use) => {
    const disk = await realpath(await mkdtemp(join(tmpdir(), 't-flow-home-')));
    await mkdir(join(disk, 'dana'));
    await mkdir(join(disk, 'switchyard'));
    await use(disk);
    await rm(disk, { recursive: true, force: true });
  },
});

const DANA = '/home/dana';
const homeAt = (path: string) => HomeFolder.of({ T_FLOW_HOME: path }, DANA);
const modeOf = async (path: string) => ((await stat(path)).mode & 0o777).toString(8);

describe('where the home folder is', () => {
  test('is .t-flow in the home of the developer, also when T_FLOW_HOME is there and empty', () => {
    for (const environment of [{}, { T_FLOW_HOME: '' }]) {
      const home = HomeFolder.of(environment, DANA);

      expect(home.flowsFile).toBe('/home/dana/.t-flow/flows.yaml');
      expect(home.named('flows.yaml')).toBe('~/.t-flow/flows.yaml');
    }
  });

  test('is named by its whole path where it is not in that home, though that begins the same', () => {
    expect(homeAt('/home/dana/kept/').named('flows.yaml')).toBe('~/kept/flows.yaml');
    expect(homeAt('/home/dana-too/kept').named('flows.yaml')).toBe(
      '/home/dana-too/kept/flows.yaml',
    );
  });

  test('is refused as anything but a whole path, ~ included: no shell has read it', () => {
    for (const path of ['kept', './kept', '~/kept']) {
      expect(() => homeAt(path)).toThrow(`T_FLOW_HOME is ${path}, and has to be a whole path.`);
    }
  });
});

describe('a home folder in a checkout of the repository', () => {
  const refusalOf = async (home: string, checkouts: string[]) =>
    homeAt(home)
      .refuseIn({ checkouts: async () => checkouts })
      .then(
        () => null,
        (error: Error) => error.message,
      );

  test('is refused, wherever in it, and as the checkout itself', async ({ disk }) => {
    const root = join(disk, 'switchyard');

    for (const home of [root, join(root, '.t-flow'), join(root, 'not', 'there', 'yet')]) {
      expect(await refusalOf(home, [root])).toContain(`${home} is in this repository`);
    }
  });

  test('is refused in any other worktree of it, where a commit brings files as well', async ({
    disk,
  }) => {
    const beside = join(disk, 'beside');
    await mkdir(beside);

    expect(await refusalOf(join(beside, 'kept'), [join(disk, 'switchyard'), beside])).toContain(
      'is in this repository',
    );
  });

  test('is refused when a link leads there', async ({ disk }) => {
    await symlink(join(disk, 'switchyard'), join(disk, 'dana', 'kept'));

    expect(await refusalOf(join(disk, 'dana', 'kept'), [join(disk, 'switchyard')])).toContain(
      'is in this repository',
    );
  });

  test('is let through beside it, though the name begins the same, and around it', async ({
    disk,
  }) => {
    const root = join(disk, 'switchyard');

    expect(await refusalOf(join(disk, 'switchyard-home'), [root])).toBeNull();
    expect(await refusalOf(join(disk, '..t-flow'), [root])).toBeNull();
    expect(await refusalOf(disk, [root])).toBeNull();
  });
});

describe('what is kept in the home folder', () => {
  test('is closed to everybody else, but for what a link of the developer’s leads to', async ({
    disk,
  }) => {
    const home = homeAt(join(disk, 'dana', '.t-flow'));
    const dotfiles = join(disk, 'dana', 'settings-of-mine.yaml');
    await mkdir(home.path, { mode: 0o755 });
    await writeFile(home.flowsFile, 'flows: {}\n');
    await chmod(home.flowsFile, 0o644);
    await writeFile(dotfiles, '');
    await chmod(dotfiles, 0o644);
    await symlink(dotfiles, home.settingsFile);

    await home.prepare();
    await home.closeAll();

    expect(await modeOf(home.path)).toBe('700');
    expect(await modeOf(home.flowsFile)).toBe('600');
    expect(await modeOf(dotfiles)).toBe('644');
  });

  test('is there whole, for the developer alone, with nothing else beside it', async ({ disk }) => {
    const home = homeAt(join(disk, 'dana', '.t-flow'));
    await home.prepare();
    expect(await home.has('flows.yaml')).toBe(false);

    await home.keep('flows.yaml', Buffer.from('flows: {}\n'));

    expect(await home.has('flows.yaml')).toBe(true);
    expect(await readFile(home.flowsFile, 'utf8')).toBe('flows: {}\n');
    expect(await modeOf(home.flowsFile)).toBe('600');
    expect(await readdir(home.path)).toEqual(['flows.yaml']);
  });

  test('counts a link that leads nowhere: something of that name is there', async ({ disk }) => {
    const home = homeAt(join(disk, 'dana', '.t-flow'));
    await home.prepare();
    await symlink(join(disk, 'nowhere'), home.flowsFile);

    expect(await home.has('flows.yaml')).toBe(true);
  });
});

describe('a home folder that a server uses at this moment', () => {
  test('is made ready by a second start all the same, though files in it come and go', async ({
    disk,
  }) => {
    const home = HomeFolder.of({}, join(disk, 'dana'));
    await home.prepare();
    let isOver = false;
    const comeAndGo = async (nth: number) => {
      const beside = join(home.arriving, String(nth), 'files');
      while (!isOver) {
        await mkdir(beside, { recursive: true });
        await Promise.all(['a', 'b', 'c'].map((name) => writeFile(join(beside, name), 'x')));
        await rm(join(home.arriving, String(nth)), { recursive: true, force: true });
      }
    };
    const others = [0, 1, 2, 3].map(comeAndGo);

    for (let nth = 0; nth < 150; nth += 1) await home.prepare();
    isOver = true;
    await Promise.all(others);

    expect(await modeOf(home.path)).toBe('700');
  });

  test('is never taken to have no flows because of an error: those would be written over', async ({
    disk,
  }) => {
    const home = HomeFolder.of({}, join(disk, 'dana'));
    await home.prepare();
    await writeFile(home.flowsFile, 'flows: {}\n');
    await chmod(home.path, 0o000);

    await expect(home.has('flows.yaml')).rejects.toThrow('EACCES');

    await chmod(home.path, 0o700);
    expect(await home.has('flows.yaml')).toBe(true);
    expect(await home.has('settings.yaml')).toBe(false);
  });
});
