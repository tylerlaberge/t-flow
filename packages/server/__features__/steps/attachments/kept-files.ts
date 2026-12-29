import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { FileStore } from '../../../src/attachments/file-store.js';

const ID = 'file-1';

/** One file that T-Flow keeps, in folders of the scenario's own, and where an agent was told that it is. */
export class KeptFiles {
  private made: Promise<FileStore> | null = null;
  private name = '';
  private told: string | null = null;

  constructor(private readonly world: TFlowWorld) {}

  async keep(name: string, text: string): Promise<void> {
    this.name = name;
    await (await this.store()).keep(ID, name, Readable.from(text));
  }

  async tell(repository: string): Promise<void> {
    this.told = (await this.store()).pathFor(repository, ID, this.name);
  }

  async discard(repository: string): Promise<void> {
    await (await this.store()).discard(ID, repository);
  }

  /** Where T-Flow has the file. */
  async kept(): Promise<string> {
    return (await this.store()).path(ID, this.name);
  }

  /** Where the agent was told that the file is. */
  get toldPlace(): string {
    if (this.told === null) throw new Error('No step before this one tells an agent of the file.');
    return this.told;
  }

  async folderOf(repository: string): Promise<string> {
    return (await this.store()).openFor(repository);
  }

  private store(): Promise<FileStore> {
    this.made ??= this.make();
    return this.made;
  }

  private async make(): Promise<FileStore> {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-files-'));
    await this.world.closing.add(() => rm(folder, { recursive: true, force: true }));
    return new FileStore(join(folder, 'files'), join(folder, 'for-agents'));
  }
}
