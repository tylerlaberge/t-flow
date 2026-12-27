import type { AddWork, WorkSource } from '@t-flow/contract';
import type { Attachments } from '../attachments/attachments.js';
import type { Uploads } from '../attachments/uploads.js';
import { Refusal } from '../errors/refusal.js';
import type { FlowsFile } from '../flows/flows-file.js';
import type { Issues } from '../github/issues.js';
import type { Moves } from '../moves/moves.js';
import type { NewWork, WorkOrder } from '../work/new-work.js';
import type { WorkRecord } from '../work/work-record.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { WorkRepository } from './work.repository.js';

/** The words of a piece of work, and the number of the issue they came from, if any. */
interface Origin {
  words: Pick<WorkOrder, 'title' | 'description' | 'source'>;
  issue: number | null;
}

/** What the board needs to put work on it and take it off. */
export interface BoardParts {
  moves: Moves;
  works: WorkRepository;
  flows: FlowsFile;
  issues: Issues;
  worktrees: WorktreeKeeper;
  uploads: Uploads;
  attachments: Attachments;
  newWork: NewWork;
}

/** The board: every piece of work, from the moment it is added until it is removed. */
export class Board {
  constructor(private readonly parts: BoardParts) {}

  get(id: string): WorkRecord {
    const work = this.parts.works.find(id);
    if (!work) throw new Refusal('not_found', `There is no work "${id}".`);
    return work;
  }

  /**
   * Adds work, described in words or taken from an issue. It gets a branch and a worktree of
   * its own, follows the flow as it is now, and starts on its first step.
   */
  async add(asked: AddWork): Promise<WorkRecord> {
    const { moves, flows, uploads, worktrees, attachments, newWork } = this.parts;
    const flow = flows.pick(asked.flow);
    const files = asked.attachments ?? [];
    uploads.mustAllWait(files);
    const origin = await this.originOf(asked);
    const order = { ...origin.words, note: asked.note?.trim() || null, flow };
    const workspace = await worktrees.make({
      title: order.title,
      issue: origin.issue,
      branch: asked.branch?.trim() || null,
    });
    try {
      return await moves.make((move) => {
        const work = move.add(newWork.record(order, workspace));
        const attached = uploads.claim(work, files, true);
        work.begin(attached.map((file) => attachments.forAgent(file)));
        return work.record;
      });
    } catch (error) {
      await worktrees.release(workspace, true);
      throw error;
    }
  }

  /**
   * Stops the work's agent and discards the work, its worktree and its files. Its branch goes
   * too, unless something was committed on it.
   */
  async remove(id: string): Promise<void> {
    await this.parts.moves.make((move) => {
      const files = this.parts.attachments.ofWork(id).map((file) => file.id);
      move.remove(move.work(id));
      move.followUps.add({ kind: 'discard-files', files });
    });
  }

  /** The words of the work, and the issue they came from if they came from one. */
  private async originOf(asked: AddWork): Promise<Origin> {
    if (asked.issue !== undefined) {
      const { title, body, repository, number, url } = await this.parts.issues.read(asked.issue);
      const source: WorkSource = { kind: 'issue', repository, number, url };
      return { words: { title, description: body, source }, issue: number };
    }
    const description = (asked.description ?? '').trim();
    const [firstLine = ''] = description.split('\n');
    const source: WorkSource = { kind: 'described' };
    return { words: { title: firstLine.trim(), description, source }, issue: null };
  }
}
