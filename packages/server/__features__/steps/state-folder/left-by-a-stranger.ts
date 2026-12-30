import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Database } from '../../../src/store/database.js';
import { MIGRATIONS } from '../../../src/store/migrations/index.js';
import { twoStageFlow } from '../../fakes/flows.js';
import { contentsOf } from './contents.js';

/** The first changes to the tables of a board: with those, a board was of one repository alone. */
const OF_ONE_REPOSITORY = 7;
/** The id of a process that no machine has. */
const NO_PROCESS = 999_999_999;
const WHEN = '2026-12-01T12:00:00.000Z';

/** What a stranger put in a folder of the repository, where a T-Flow might look for its own. */
export class LeftByAStranger {
  private path = '';
  private before: Record<string, string> = {};

  constructor(private readonly world: TFlowWorld) {}

  /** The files that it leaves, each by its path from the folder. */
  static readonly FILES = ['files/a-file/plan.md', 'key', 'server.json', 't-flow.db'];

  async leaveIn(folder: string): Promise<void> {
    const { project } = await this.world.repository();
    this.path = project.path(folder);
    await this.write('files/a-file/plan.md', '# The plan\n');
    await this.write('key', `${'o'.repeat(43)}\n`);
    const note = { pid: NO_PROCESS, url: 'http://localhost:9', turnKey: 'x' };
    await this.write('server.json', JSON.stringify(note));
    this.makeBoard(project.path('.git'));
    this.before = await contentsOf(this.path);
  }

  /** Every file that was left, with what is in it. */
  get left(): Record<string, string> {
    if (this.path === '') throw new Error('No step before this one left anything.');
    return this.before;
  }

  /** Every file that is there now. */
  now(): Promise<Record<string, string>> {
    return contentsOf(this.path);
  }

  private async write(file: string, text: string): Promise<void> {
    const path = `${this.path}/${file}`;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
  }

  /** A board with work that waits at the first gate, by which the human trusts what has this git folder. */
  private makeBoard(gitFolder: string): void {
    const board = new Database(`${this.path}/t-flow.db`);
    board.migrate(MIGRATIONS.filter(({ id }) => id <= OF_ONE_REPOSITORY));
    insert(board, 'trust', { git_folder: gitFolder, given_at: WHEN });
    insert(board, 'work', {
      id: 'a-work',
      title: 'Record a demo',
      description: 'As it was described.',
      source: JSON.stringify({ kind: 'described' }),
      flow: JSON.stringify(twoStageFlow()),
      state: 'paused',
      cycle: 1,
      position: 0,
      step_times: '[]',
      resumed: 0,
      branch: 'tf/record-a-demo',
      base_commit: '1234567890123456789012345678901234567890',
      input_tokens: 0,
      output_tokens: 0,
      cost_usd: 0,
      added_at: WHEN,
    });
    insert(board, 'attachments', {
      id: 'a-file',
      work_id: 'a-work',
      name: 'plan.md',
      media_type: 'text/markdown',
      size: 11,
      added_by: 'you',
      cycle: 1,
    });
    board.close();
  }
}

function insert(board: Database, table: string, row: Record<string, string | number>): void {
  const names = Object.keys(row);
  const marks = names.map(() => '?').join(', ');
  board.run(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${marks})`, ...Object.values(row));
}
