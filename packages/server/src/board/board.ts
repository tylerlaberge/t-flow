import type { AddWork, Flow, FlowInput } from '@t-flow/contract';
import type { Attachments } from '../attachments/attachments.js';
import type { Uploads } from '../attachments/uploads.js';
import { Refusal } from '../errors/refusal.js';
import type { FlowsFile } from '../flows/flows-file.js';
import { GivenLink } from '../links/given-link.js';
import type { Moves } from '../moves/moves.js';
import type { RepositoryOnBoard } from '../repositories/repository-on-board.js';
import type { NewWork, WorkOrder } from '../work/new-work.js';
import type { WorkRecord } from '../work/work-record.js';
import type { WorkRepository } from './work.repository.js';

/** Each input a flow can take, as it is named to a person. */
const NAMED: Record<FlowInput, string> = {
  link: 'a link',
  description: 'a description',
};

/** What a piece of work is, as it was given: in words, or as the link that leads to it. */
type Origin = Pick<WorkOrder, 'title' | 'description' | 'source' | 'links'>;

/** What the board needs to put work on it and take it off. */
export interface BoardParts {
  moves: Moves;
  works: WorkRepository;
  flows: FlowsFile;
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
   * Adds work to a repository, given as its flow takes it: a link, or a description in words.
   * It gets a branch and a worktree of its own there, follows the flow as it is now, and starts on
   * its first step.
   */
  async add(
    asked: AddWork,
    { id: repository, record, tools }: RepositoryOnBoard,
  ): Promise<WorkRecord> {
    const { moves, flows, uploads, attachments, newWork } = this.parts;
    const flow = flows.pick(asked.flow, record.name);
    this.mustBeWhatTheFlowTakes(flow, asked);
    const files = asked.attachments ?? [];
    uploads.mustAllWait(files);
    const order = {
      repository,
      ...this.originOf(asked),
      note: asked.note?.trim() || null,
      flow,
      modelPicked: asked.model ?? null,
    };
    const workspace = await tools.worktrees.make({
      title: order.title,
      branch: asked.branch?.trim() || null,
    });
    try {
      return await moves.make((move) => {
        const work = move.add(newWork.record(order, workspace));
        const attached = uploads.claim(work, files, true);
        work.begin(attached.map((file) => attachments.forAgent(repository, file)));
        return work.record;
      });
    } catch (error) {
      await tools.worktrees.release(workspace, true);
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
      move.remove(move.work(id), files);
    });
  }

  /** Refuses work that is given as a link to a flow that takes a description, or the reverse. */
  private mustBeWhatTheFlowTakes(flow: Flow, asked: AddWork): void {
    const given: FlowInput = asked.link === undefined ? 'description' : 'link';
    if (given === flow.input) return;
    throw new Refusal(
      'invalid_input',
      `"${flow.name}" takes ${NAMED[flow.input]}, not ${NAMED[given]}.`,
    );
  }

  /** Where a link leads is not looked at: its agent reads it, and gives the work a title of its own. */
  private originOf(asked: AddWork): Origin {
    if (asked.link !== undefined) {
      const given = GivenLink.read(asked.link);
      const link = given.link();
      const source = { kind: 'link', url: link.url } as const;
      return { title: given.title, description: '', source, links: [link] };
    }
    const description = (asked.description ?? '').trim();
    const [firstLine = ''] = description.split('\n');
    return { title: firstLine.trim(), description, source: { kind: 'described' }, links: [] };
  }
}
