import { type FollowUp, FollowUps } from '../../src/work/follow-ups.js';
import { Instructions } from '../../src/work/instructions.js';
import { NewWork, type WorkOrder } from '../../src/work/new-work.js';
import { Places } from '../../src/work/places.js';
import { Work } from '../../src/work/work.js';
import type { WorkRecord } from '../../src/work/work-record.js';
import { twoStageFlow } from '../fakes/flows.js';
import { NumberedIds } from '../fakes/numbered-ids.js';
import { RecordingTranscript } from '../fakes/recording-transcript.js';
import { TickingClock } from '../fakes/ticking-clock.js';

/**
 * One piece of work on the two-stage flow, with everything around it in memory: its transcript,
 * what follows its moves, and the places agents run in.
 */
export class WorkBench {
  readonly transcript = new RecordingTranscript();
  readonly followUps = new FollowUps();
  readonly places: Places;
  readonly work: Work;

  /** `freePlaces`: how many agents may still start. */
  constructor(freePlaces = 1) {
    this.places = new Places(freePlaces, 0, 0);
    this.work = new Work(this.newRecord(), {
      transcript: this.transcript,
      followUps: this.followUps,
      places: this.places,
      instructions: new Instructions(),
      clock: new TickingClock(),
      ids: new NumberedIds(),
    });
  }

  /** New work, begun: on its first step, or queued for it. */
  static begun(freePlaces = 1): WorkBench {
    const bench = new WorkBench(freePlaces);
    bench.work.begin([]);
    return bench;
  }

  /** Work whose agent has handed over both of its steps: it waits at the gate "Judge it". */
  static atTheGate(): WorkBench {
    const bench = WorkBench.begun();
    bench.work.handOver({ id: 'handoff-1', title: 'Written' });
    bench.work.handOver({ id: 'handoff-2', title: 'Checked' });
    return bench;
  }

  /** The name of the step the work is on. */
  get step(): string {
    return this.work.place.step.name;
  }

  /** What the agent was told, oldest first. */
  get told(): string[] {
    return this.transcript.of('told');
  }

  /** The kinds of what was left to do after the moves, in order. */
  get followed(): FollowUp['kind'][] {
    return this.followUps.all.map((followUp) => followUp.kind);
  }

  private newRecord(): WorkRecord {
    const order: WorkOrder = {
      title: 'Rate-limit the events API',
      description: 'Rate-limit the events API\n\nHold each key to 600 requests a minute.',
      note: null,
      source: { kind: 'described' },
      flow: twoStageFlow(),
      modelPicked: null,
    };
    return new NewWork(new NumberedIds(), new TickingClock()).record(order, {
      branch: 'tf/rate-limit-the-events-api',
      worktree: '/worktrees/tf-rate-limit-the-events-api',
      baseCommit: 'abc123',
    });
  }
}
