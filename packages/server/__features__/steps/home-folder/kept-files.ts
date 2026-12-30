import { chmod, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { HomeFolder } from '../../../src/server/home-folder.js';

/** A home folder by itself, with no T-Flow that runs in it. */
export class HomeByItself {
  private made: Promise<HomeFolder> | null = null;
  /** What came of making it ready again and again. */
  failures: unknown[] = [];

  constructor(private readonly world: TFlowWorld) {}

  folder(): Promise<HomeFolder> {
    this.made ??= this.make();
    return this.made;
  }

  /** Takes from T-Flow every right to look into it, until this is undone or the scenario ends. */
  async shut(): Promise<() => Promise<void>> {
    const { path } = await this.folder();
    const open = () => chmod(path, 0o700);
    await this.world.closing.add(open);
    await chmod(path, 0o000);
    return open;
  }

  /** Has so many others make files in it and delete them, until the scenario ends or this is called. */
  async comeAndGo(others: number): Promise<() => Promise<void>> {
    const { arriving } = await this.folder();
    let isOver = false;
    const one = async (nth: number) => {
      const folder = join(arriving, String(nth));
      while (!isOver) {
        await mkdir(join(folder, 'files'), { recursive: true });
        await Promise.all(
          ['a', 'b', 'c'].map((name) => writeFile(join(folder, 'files', name), 'x')),
        );
        await rm(folder, { recursive: true, force: true });
      }
    };
    const all = Promise.all(Array.from({ length: others }, (_, nth) => one(nth)));
    const end = async () => {
      isOver = true;
      await all;
    };
    await this.world.closing.add(end);
    return end;
  }

  private async make(): Promise<HomeFolder> {
    const { project } = await this.world.repository();
    const home = HomeFolder.of({}, project.outside('dana'));
    await home.prepare();
    return home;
  }
}
