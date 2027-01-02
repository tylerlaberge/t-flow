import type { Attachment, ContextUsage, Question, Usage } from '@t-flow/contract';
import type { KeyEraser } from '../access/key-eraser.js';
import type { Attachments, StagedFile } from '../attachments/attachments.js';
import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import type { Handoffs } from '../handoffs/handoffs.js';
import { GivenLink } from '../links/given-link.js';
import type { Moves } from '../moves/moves.js';
import type { UsageRepository } from '../project/usage.repository.js';
import type { Repositories } from '../repositories/repositories.js';
import type { Clock } from '../system/clock.js';
import type { WorktreeFiles } from '../workspace/worktree-files.js';
import {
  AgentListener,
  type AttachmentDraft,
  type HandoffDraft,
  type Instruction,
  type QuestionDraft,
  type ReachedLimit,
  type Todo,
  type ToolCallFinished,
  type ToolCallStarted,
} from './agent-runtime.js';

/** What taking in an agent's reports needs. */
export interface ReportParts {
  moves: Moves;
  works: WorkRepository;
  repositories: Pick<Repositories, 'isReady'>;
  handoffs: Handoffs;
  attachments: Attachments;
  worktreeFiles: WorktreeFiles;
  usage: UsageRepository;
  clock: Clock;
  /** Takes T-Flow's keys out of why an agent failed: that is kept, and told to the agent that is tried again. */
  keys: Pick<KeyEraser, 'erase'>;
}

/**
 * What the agent of one piece of work reports, taken in: each report is a move on the board.
 * The work's own rules decide what a report leads to, or refuse it.
 */
export class AgentReports extends AgentListener {
  constructor(
    private readonly work: string,
    private readonly parts: ReportParts,
  ) {
    super();
  }

  said(text: string): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).says(text));
  }

  thought(seconds: number, text: string | null): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).thinks(seconds, text));
  }

  toolStarted(call: ToolCallStarted): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).startsTool(call));
  }

  toolFinished(call: ToolCallFinished): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).finishesTool(call));
  }

  toolCutOff(call: string): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).cutsOffTool(call));
  }

  planned(todos: Todo[]): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).plans(todos));
  }

  /**
   * The files handed over are taken in first, so that the handoff, its files, its links and the work's
   * next step are saved as one move. Whatever of its links leads to a web page is one of the work's.
   */
  async handedOver(draft: HandoffDraft): Promise<void> {
    const worktree = this.worktreeOfWorkingAgent();
    const staged = await this.staged(worktree, draft.attachments);
    try {
      const links = draft.links.flatMap(({ url, label }) => GivenLink.in(url)?.link(label) ?? []);
      const kept = await this.parts.moves.make((move) => {
        const work = move.work(this.work);
        const files = staged.map((file) =>
          this.parts.attachments.keep(work, file, { by: 'agent', caption: null }),
        );
        work.handOver(this.parts.handoffs.keep(work, draft, files));
        work.isLinkedTo(links);
        return files;
      });
      await this.unstageUnless(staged, kept);
    } catch (error) {
      await this.parts.attachments.unstage(staged);
      throw error;
    }
  }

  named(title: string): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).isNamed(title));
  }

  async attached(draft: AttachmentDraft): Promise<Attachment> {
    const [file] = await this.staged(this.worktree(), [draft.path]);
    if (!file) throw new Refusal('file_not_found', `There is no file ${draft.path} to attach.`);
    try {
      const kept = await this.parts.moves.make((move) =>
        this.parts.attachments.keep(move.work(this.work), file, {
          by: 'agent',
          caption: draft.caption,
        }),
      );
      await this.unstageUnless([file], [kept]);
      return kept;
    } catch (error) {
      await this.parts.attachments.unstage([file]);
      throw error;
    }
  }

  asked(question: QuestionDraft): Promise<Question> {
    return this.parts.moves.make((move) => move.work(this.work).asks(question));
  }

  stopped(): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).agentStopped());
  }

  wentOn(): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).agentWentOn());
  }

  reachedLimit(limit: ReachedLimit): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).reachedLimit(limit));
  }

  /**
   * An agent whose disk was unplugged may fail before T-Flow has seen that it is gone. That is no fault of
   * its work, which is taken up again once the disk is back. So the repository is looked at first. What
   * the agent was to be told is kept until then.
   */
  async failed(message: string, untold?: Instruction): Promise<void> {
    const { repositories, works, moves, keys } = this.parts;
    const repository = works.find(this.work)?.repository;
    if (repository !== undefined && !(await repositories.isReady(repository))) {
      if (untold) await this.couldNotHear(untold);
      return;
    }
    await moves.make((move) => move.work(this.work).fail(keys.erase(message), untold));
  }

  couldNotHear(untold: Instruction): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).couldNotHear(untold));
  }

  startedOver(told: string): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).startsOver(told));
  }

  runsWith(model: string): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).runsWith(model));
  }

  /** The agent reports its total so far. What that adds to its last report was spent now. */
  used(usage: Usage): Promise<void> {
    return this.parts.moves.make((move) => {
      const spent = move.work(this.work).reportUsage(usage);
      this.parts.usage.add(this.work, this.parts.clock.timestamp(), spent);
    });
  }

  fillsContext(context: ContextUsage): Promise<void> {
    return this.parts.moves.make((move) => move.work(this.work).fillsContext(context));
  }

  /** The agent is picked up differently from now on: what is stored of it is replaced. */
  async noted(reference: string): Promise<void> {
    this.parts.works.keepAgentReference(this.work, reference);
  }

  /** Throws away the copies that were not kept after all: the same file was attached already. */
  private unstageUnless(staged: readonly StagedFile[], kept: readonly Attachment[]): Promise<void> {
    const keptIds = new Set(kept.map((file) => file.id));
    return this.parts.attachments.unstage(staged.filter((file) => !keptIds.has(file.id)));
  }

  /** Copies of these files of the worktree, as they are now. All of them, or none. */
  private async staged(worktree: string, paths: readonly string[]): Promise<StagedFile[]> {
    const found = await Promise.all(
      paths.map((path) => this.parts.worktreeFiles.find(worktree, path)),
    );
    return Promise.all(found.map((file) => this.parts.attachments.stageCopy(file)));
  }

  /** The worktree of the work, for an agent that may hand over: one that is working on a step. */
  private worktreeOfWorkingAgent(): string {
    const record = this.parts.works.find(this.work);
    if (record?.state !== 'working') {
      throw new Refusal('not_working', 'Only an agent that is working on a step can hand it over.');
    }
    return this.worktree();
  }

  private worktree(): string {
    const record = this.parts.works.find(this.work);
    if (!record) throw new Refusal('not_found', `There is no work "${this.work}".`);
    if (record.worktree === null) {
      throw new Refusal('work_done', `"${record.title}" is done: it has no worktree any more.`);
    }
    return record.worktree;
  }
}
