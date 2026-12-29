import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Flow } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { flowsFileOf } from '@t-flow/testing/flow/flow-sketch';
import { FlowsFile, type TakenIn } from '../../../src/flows/flows-file.js';
import { FlowsReader } from '../../../src/flows/flows-reader.js';

const NAME = '~/.t-flow/flows.yaml';

/** The text of a flows file with these flows, each of one step, by their ids. */
const textOf = (flows: Record<string, string>) =>
  flowsFileOf(
    Object.entries(flows).map(([id, name]) => ({
      id,
      name,
      lines: {},
      steps: [
        {
          stage: 'Try it',
          step: 'Try it',
          by: 'agent',
          guidance: 'Try the quickest.',
          returnsTo: '',
        },
      ],
    })),
  );

/** The human's own flows file by itself, with no server, and the flows of one repository that come to it. */
export class HumansFlows {
  /** What became of each flow that came along. */
  reported: TakenIn[] | null = null;
  private repository = '';
  private itsFlows = '';
  private text = '';
  private folder = '';

  constructor(private readonly world: TFlowWorld) {}

  async hasOnly(name: string): Promise<void> {
    this.folder = await mkdtemp(join(tmpdir(), 't-flow-flows-'));
    await this.world.closing.add(() => rm(this.folder, { recursive: true, force: true }));
    this.text = textOf({ [name.toLowerCase()]: name });
    await writeFile(this.path, this.text);
  }

  repositoryHas(repository: string, flows: Record<string, string>): void {
    this.repository = repository;
    this.itsFlows = textOf(flows);
  }

  async cannotBeWritten(): Promise<void> {
    await chmod(this.folder, 0o500);
    await this.world.closing.add(() => chmod(this.folder, 0o700));
  }

  comeAlong(): void {
    const from = { name: this.repository, folder: 'ledger' };
    this.reported = this.file.takeIn(this.itsFlows, from);
  }

  /** The flows that the file has now. */
  get flows(): Flow[] {
    return this.file.current().flows;
  }

  /** The name of the repository that the flows are from. */
  get nameOfRepository(): string {
    return this.repository;
  }

  async saysWhatItSaid(): Promise<boolean> {
    return (await readFile(this.path, 'utf8')) === this.text;
  }

  private get path(): string {
    return join(this.folder, 'flows.yaml');
  }

  private get file(): FlowsFile {
    return new FlowsFile(this.path, NAME, new FlowsReader(NAME));
  }
}
