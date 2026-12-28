import type { Question, Work } from '@t-flow/contract';
import type { Attachments } from '../attachments/attachments.js';
import { FlowCourse } from '../flows/flow-course.js';
import type { Handoffs } from '../handoffs/handoffs.js';
import type { HeavyTurns } from '../heavy/heavy-turns.js';
import type { PlanHold } from '../limits/plan-hold.js';
import type { PlanHoldRepository } from '../limits/plan-hold.repository.js';
import type { ModelChoice } from '../models/model-choice.js';
import type { Repositories } from '../repositories/repositories.js';
import { Headcount } from '../work/headcount.js';
import { LiveLine, type PlacesNow } from '../work/live-line.js';
import { Progress } from '../work/progress.js';
import { NEEDS_YOU } from '../work/standing.js';
import type { OpenQuestion, WorkRecord } from '../work/work-record.js';
import type { WorkRepository } from './work.repository.js';

/** The board as it stands, for showing work: who queues in what order, and how many agents run. */
interface BoardNow {
  /** The repositories whose work is not on hold. */
  shown: ReadonlySet<string>;
  /** The place in the queue of each piece of work that waits there, counted from 1. */
  queue: ReadonlyMap<string, number>;
  places: PlacesNow;
  hold: PlanHold | null;
}

/** Each piece of work as the API shows it: what is kept of it, and what follows from that. */
export class WorkViews {
  constructor(
    private readonly works: WorkRepository,
    private readonly handoffs: Handoffs,
    private readonly attachments: Attachments,
    private readonly modelChoice: ModelChoice,
    private readonly heavy: Pick<HeavyTurns, 'of' | 'count'>,
    private readonly holds: Pick<PlanHoldRepository, 'find'>,
    /** How many agents may run at once. */
    private readonly limit: number,
    private readonly repositories: Pick<Repositories, 'ready' | 'notOnHold'>,
  ) {}

  of(work: WorkRecord): Work {
    return this.shown(work, this.boardNow(), this.attachments.countOfWork(work.id));
  }

  /** Every piece of work of every repository, in the order it was added. */
  all(): Work[] {
    const board = this.boardNow();
    const files = this.attachments.countByWork();
    return this.works.all().map((work) => this.shown(work, board, files.get(work.id) ?? 0));
  }

  private shown(work: WorkRecord, board: BoardNow, files: number): Work {
    const place = work.position === null ? null : new FlowCourse(work.flow).at(work.position);
    const handoff = work.gateHandoff === null ? null : this.handoffs.find(work.gateHandoff);
    const heavy = this.heavy.of(work.id);
    return {
      id: work.id,
      repository: work.repository,
      title: work.title,
      description: work.description,
      note: work.note,
      source: work.source,
      flow: work.flow,
      state: work.state,
      needsYou: NEEDS_YOU[work.state] && board.shown.has(work.repository),
      needsYouSince: work.needsYouSince,
      addedAt: work.addedAt,
      doneAt: work.doneAt,
      cycle: work.cycle,
      stage: place?.stage.name ?? null,
      step: place?.step.name ?? null,
      steps: new Progress(work).steps,
      sentBack: work.sentBack,
      live: new LiveLine(
        work,
        handoff,
        board.places,
        { own: heavy, all: this.heavy.count },
        board.hold,
      ).text,
      queuePosition: board.queue.get(work.id) ?? null,
      resumed: work.resumed,
      failure: work.failure,
      question: work.question === null ? null : this.asked(work.question),
      handoff,
      branch: work.branch,
      worktree: work.worktree,
      pullRequest: work.pullRequest,
      attachments: files,
      model: { ...this.modelChoice.of(work), running: work.modelRunning },
      usage: work.usage,
      context: work.context,
      heavy,
    };
  }

  /** The question without what T-Flow and the runtime keep of it for themselves. */
  private asked(open: OpenQuestion): Question | null {
    const { entry: _entry, reference: _reference, answer, ...question } = open;
    // One that is answered is no longer asked, though its agent has yet to hear it.
    return answer === undefined ? question : null;
  }

  private boardNow(): BoardNow {
    const { ready, notOnHold } = this.repositories;
    const { running } = new Headcount(this.works.countByState(ready));
    return {
      shown: new Set(notOnHold),
      queue: new Map(this.works.queue(notOnHold).map(({ id }, index) => [id, index + 1])),
      places: { running, limit: this.limit },
      hold: this.holds.find(),
    };
  }
}
