import { chmod, lstat, readdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Flow } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { flowsFileOf } from '@t-flow/testing/flow/flow-sketch';

/** A flows file that holds one flow of this name, with one step. */
const fileWith = (name: string) =>
  flowsFileOf([
    {
      id: name.toLowerCase(),
      name,
      lines: {},
      steps: [{ stage: 'Try it', step: 'Try it', by: 'agent', guidance: 'Try it.', returnsTo: '' }],
    },
  ]);

/** What stands around the flows file on the disk while flows are added to it. */
export class AddedFlows {
  private filesBefore: string[] = [];
  /** The file that a link in the place of the flows file leads to. */
  private elsewhere: { path: string; text: string } | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Adds this many flows of one name, without waiting for one before the next. */
  async add(name: string, count = 1): Promise<Flow[]> {
    const { api } = await this.world.tFlow();
    this.filesBefore = await this.files();
    const yaml = fileWith(name);
    return Promise.all(Array.from({ length: count }, () => api.addFlow({ yaml })));
  }

  /** Whether the folder of the flows file has just the files that it had before the last was added. */
  async leftNothing(): Promise<boolean> {
    return (await this.files()).join('\n') === this.filesBefore.join('\n');
  }

  /** Changes who may use the flows file, while T-Flow runs: at each start it closes its folder to others. */
  async openTo(mode: number): Promise<void> {
    const { project } = await this.world.tFlow();
    await chmod(project.flowsPath, mode);
  }

  async mode(): Promise<number> {
    const { project } = await this.world.repository();
    return (await lstat(project.flowsPath)).mode & 0o777;
  }

  async linkTo(name: string): Promise<void> {
    const { project } = await this.world.repository();
    this.elsewhere = { path: project.outside('elsewhere.yaml'), text: fileWith(name) };
    await writeFile(this.elsewhere.path, this.elsewhere.text);
    await project.deleteFlows();
    await symlink(this.elsewhere.path, project.flowsPath);
  }

  async isLink(): Promise<boolean> {
    const { project } = await this.world.repository();
    return (await lstat(project.flowsPath)).isSymbolicLink();
  }

  async elsewhereIsAsItWas(): Promise<boolean> {
    if (this.elsewhere === null) throw new Error('The flows file never was a link.');
    return (await readFile(this.elsewhere.path, 'utf8')) === this.elsewhere.text;
  }

  private async files(): Promise<string[]> {
    const { project } = await this.world.repository();
    return (await readdir(dirname(project.flowsPath))).sort();
  }
}
