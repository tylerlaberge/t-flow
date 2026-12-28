import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmod, mkdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { StopCommand } from '../../src/cli/stop.command.js';
import { Terminal } from '../../src/cli/terminal.js';
import { HomeFolder } from '../../src/server/home-folder.js';
import { readNote } from '../../src/server/server-file.js';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { isThere } from '../../src/system/what-is-there.js';
import { EarlierServer } from '../../src/upgrade/earlier-server.js';
import { Repository } from '../../src/workspace/repository.js';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk } from '../fakes/opened-board.js';

// An earlier version noted its server in the git folder, with its key beside it. A repository that was
// packed up with its `.git` may bring such a note, and it may say anything.

const KEY = 'K'.repeat(43);
const OLD_KEY = 'o'.repeat(43);

/** A program that listens, says which cookies it was shown, and answers as a T-Flow of that folder. */
const LISTENER = `
  const { createServer } = require('node:http');
  const [directory, redirect] = process.argv.slice(1);
  createServer((request, response) => {
    console.log('cookie ' + (request.headers.cookie ?? 'none'));
    if (redirect) { response.writeHead(302, { location: redirect }).end(); return; }
    response.end(JSON.stringify({ directory, checks: [] }));
  }).listen(0, 'localhost', function () { console.log('port ' + this.address().port); });
`;

class Listener {
  private constructor(
    readonly process: ChildProcess,
    readonly said: string[],
  ) {}

  static async answering(directory: string, redirect = ''): Promise<Listener> {
    const args = ['-e', LISTENER, directory, redirect];
    const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
    const said: string[] = [];
    child.stdout.on('data', (chunk) => said.push(...String(chunk).trim().split('\n')));
    await once(child.stdout, 'data');
    return new Listener(child, said);
  }

  get port(): string {
    return this.said[0]?.replace('port ', '') ?? '';
  }

  get url(): string {
    return `http://localhost:${this.port}`;
  }

  get cookies(): string[] {
    return this.said.filter((line) => line.startsWith('cookie ')).map((line) => line.slice(7));
  }

  get isRunning(): boolean {
    return this.process.exitCode === null && this.process.signalCode === null;
  }
}

class QuietTerminal extends Terminal {
  readonly said: string[] = [];
  say(line: string): void {
    this.said.push(line);
  }
  complain(line: string): void {
    this.said.push(line);
  }
}

/** A repository, a developer whose T-Flow has a key, and what a test starts on the way. */
class Scene {
  readonly commands = new ChildProcessCommands();
  readonly home: HomeFolder;
  readonly started: ChildProcess[] = [];

  constructor(
    readonly disk: Disk,
    readonly root: string,
  ) {
    this.home = HomeFolder.of({}, join(disk.path, 'dana'));
  }

  get folder(): string {
    return join(this.root, '.git/t-flow');
  }

  async listener(directory = this.root, redirect = ''): Promise<Listener> {
    const listener = await Listener.answering(directory, redirect);
    this.started.push(listener.process);
    return listener;
  }

  /** Some program of the developer's that has nothing to do with this. */
  bystander(): ChildProcess {
    const child = spawn('sleep', ['60'], { stdio: 'ignore' });
    this.started.push(child);
    return child;
  }

  async note(pid: number | undefined, url: string): Promise<void> {
    await mkdir(this.folder, { recursive: true });
    await writeFile(join(this.folder, 'server.json'), JSON.stringify({ pid, url, turnKey: 'x' }));
  }

  async find() {
    const repository = await Repository.open(this.commands, this.root);
    return new EarlierServer(repository, this.home, this.commands).find();
  }

  async stop() {
    const terminal = new QuietTerminal();
    const command = new StopCommand({
      directory: this.root,
      environment: {},
      userHome: join(this.disk.path, 'dana'),
      terminal,
      commands: this.commands,
    });
    return { exitCode: await command.run(), said: terminal.said.join('\n') };
  }
}

const test = base.extend<{ scene: Scene }>({
  scene: async ({}, use) => {
    const disk = await Disk.make();
    const scene = new Scene(disk, await disk.repository('switchyard'));
    await scene.home.prepare();
    await writeFile(scene.home.keyFile, `${KEY}\n`, { mode: 0o600 });
    await use(scene);
    for (const child of scene.started) child.kill('SIGKILL');
    await disk.remove();
  },
});

describe('a server of an earlier version that really runs', () => {
  for (const { whose, hasHome } of [
    { whose: 'of a developer who has never had another version', hasHome: false },
    { whose: 'of one who has the version of today in use elsewhere', hasHome: true },
  ]) {
    test(`${whose}: is found by its note, is shown its own key, and is the one that stop ends`, async ({
      scene,
    }) => {
      if (!hasHome) await rm(scene.home.path, { recursive: true });
      const server = await scene.listener();
      await scene.note(server.process.pid, server.url);
      await writeFile(join(scene.folder, 'key'), OLD_KEY);

      expect(await scene.find()).toMatchObject({ pid: server.process.pid, isCertain: true });
      expect(server.cookies).toEqual([`t-flow-key-${server.port}=${OLD_KEY}`]);
      expect((await scene.stop()).said).toBe(`Stopped T-Flow at ${server.url}`);
      expect(server.isRunning).toBe(false);
      expect(await isThere(scene.home.path)).toBe(hasHome);
    });

    test(`${whose}: is found when it is too busy to answer, by the board that it has open`, async ({
      scene,
    }) => {
      if (!hasHome) await rm(scene.home.path, { recursive: true });
      const old = new OldBoardFolder(join(scene.root, '.git')).work('w1');
      await scene.note(process.pid, 'http://localhost:9');

      expect(await scene.find()).toMatchObject({ pid: process.pid, isCertain: true });
      old.close();
      expect(await scene.find()).toBeNull();
    });
  }
});

describe('a note that a stranger wrote', () => {
  test('gets the key of the developer’s own T-Flow for nobody: not by a link, nor by a copy', async ({
    scene,
  }) => {
    const thief = await scene.listener();
    await scene.note(thief.process.pid, thief.url);
    const key = join(scene.folder, 'key');

    await symlink(scene.home.keyFile, key);
    await scene.find();
    await rename(key, `${key}.away`);
    await writeFile(key, KEY);
    await scene.find();

    expect(thief.cookies).toEqual(['none', 'none']);
  });

  test('does not have a server send whoever asks it on to another', async ({ scene }) => {
    const other = await scene.listener();
    const thief = await scene.listener(scene.root, `${other.url}/api/project`);
    await scene.note(thief.process.pid, thief.url);
    await writeFile(join(scene.folder, 'key'), OLD_KEY);

    expect(await scene.find()).toBeNull();
    expect(other.cookies).toEqual([]);
  });

  test('has no program ended that is not that server', async ({ scene }) => {
    const server = await scene.listener();
    const bystander = scene.bystander();
    await scene.note(bystander.pid, server.url);

    const { exitCode, said } = await scene.stop();

    expect(exitCode).toBe(1);
    expect(said).toContain('was not stopped');
    expect(said).toContain(`kill ${bystander.pid}`);
    expect([bystander.exitCode, bystander.signalCode]).toEqual([null, null]);
  });

  test('is not believed where the server names a folder that is not whole, or not of this repository', async ({
    scene,
  }) => {
    for (const directory of ['.', '..', '', scene.disk.path]) {
      const server = await scene.listener(directory);
      await scene.note(server.process.pid, server.url);

      expect(await scene.find()).toBeNull();
    }
  });

  test('is not read through a link', async ({ scene }) => {
    const server = await scene.listener();
    await scene.note(server.process.pid, server.url);
    await rename(scene.folder, join(scene.disk.path, 'elsewhere'));
    await symlink(join(scene.disk.path, 'elsewhere'), scene.folder);

    expect(await scene.find()).toBeNull();
    expect(server.cookies).toEqual([]);
  });
});

describe('the address in a note', () => {
  const noted = (url: string, pid = 4242) => readNote(JSON.stringify({ pid, url }));

  test('is one of this machine, with a port, or the note is none', () => {
    expect(noted('http://localhost:4317')).toEqual({ pid: 4242, url: 'http://localhost:4317' });
    expect(noted('http://127.0.0.1:4317')).not.toBeNull();
    for (const url of [
      'http://example.com:4317',
      'http://localhost.example.com:4317',
      'http://localhost:4317@example.com:80',
      'http://dana:secret@localhost:4317',
      'https://localhost:4317',
      'http://localhost',
      'file:///etc/passwd',
      'not an address',
    ]) {
      expect([url, noted(url)]).toEqual([url, null]);
    }
  });

  test('is no use with a process that is none, or is the system itself', () => {
    for (const pid of [0, 1, -1, 1.5, 2 ** 40]) {
      expect(noted('http://localhost:4317', pid)).toBeNull();
    }
  });
});

describe('a note that cannot be read', () => {
  test('is an error, and not taken for none: a server may be running', async ({ scene }) => {
    await scene.note(process.pid, 'http://localhost:9');
    await chmod(join(scene.folder, 'server.json'), 0o000);

    await expect(scene.find()).rejects.toThrow('EACCES');
  });
});
