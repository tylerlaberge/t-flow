import type { Flow } from '@t-flow/contract';
import type { FileForAgent, Instruction } from '../../../src/agents/agent-runtime.js';
import { GivenLink } from '../../../src/links/given-link.js';
import { type FollowUp, FollowUps } from '../../../src/work/follow-ups.js';
import { Instructions } from '../../../src/work/instructions.js';
import { NewWork, type WorkOrder } from '../../../src/work/new-work.js';
import { Places } from '../../../src/work/places.js';
import { Work } from '../../../src/work/work.js';
import { twoStageFlow } from '../../fakes/flows.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { RecordingTranscript } from '../../fakes/recording-transcript.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

type Step = Flow['stages'][number]['steps'][number];

const MOST_STEPS = 10;

/** Described in words, on a flow of two stages: Write it, Check it and Judge it, then Ship it. */
const AS_USUAL: WorkOrder = {
  repository: 'switchyard',
  title: 'Rate-limit the events API',
  description: 'Rate-limit the events API\n\nHold each key to 600 requests a minute.',
  note: null,
  source: { kind: 'described' },
  links: [],
  flow: twoStageFlow(),
  modelPicked: null,
};

const WORKSPACE = {
  branch: 'tf/rate-limit-the-events-api',
  worktree: '/worktrees/tf-rate-limit-the-events-api',
  baseCommit: 'abc123',
};

/**
 * One piece of work with no server around it: its transcript, the places agents run in, and what its moves
 * leave to be done are all in memory. It begins when a step first needs it, so a step before that can say
 * what is not as usual.
 */
export class WorkByItself {
  readonly transcript = new RecordingTranscript();
  readonly instructions = new Instructions();
  private readonly followUps = new FollowUps();
  private readonly places = new Places(1, 0, 0);
  private readonly files: FileForAgent[] = [];
  private order = AS_USUAL;
  private made: Work | null = null;
  private seen = 0;

  /** Says what is not as usual in the work. */
  is(unusual: Partial<WorkOrder>): void {
    if (this.made)
      throw new Error('The work is there already. Say this before a step that needs it.');
    this.order = { ...this.order, ...unusual };
  }

  /** Work that the human described: its first line is its title. */
  isDescribedAs(description: string): void {
    const [title = ''] = description.split('\n');
    this.is({ title, description });
  }

  /** Work as a link gives it, which T-Flow has not read. */
  isFrom(url: string): void {
    const given = GivenLink.read(url);
    const link = given.link();
    this.is({
      title: given.title,
      description: '',
      source: { kind: 'link', url: link.url },
      links: [link],
    });
  }

  /** Work that came from a link on a board of before, which could not be given now. */
  isFromAnOldLink(url: string): void {
    if (GivenLink.in(url) !== null) throw new Error(`"${url}" would be taken now.`);
    this.is({ title: 'x', description: '', source: { kind: 'link', url } });
  }

  /** Has its flow say this of a step. */
  isToldAt(name: string, guidance: string): void {
    this.changesSteps((step) => [step.name === name ? { ...step, guidance } : step]);
  }

  /** Has its flow go on with a step of the agent's after this gate. */
  goesOnAfter(gate: string, name: string): void {
    const next: Step = {
      id: 'after-the-gate',
      name,
      by: 'agent',
      guidance: `${name}.`,
      changesReturnTo: null,
    };
    this.changesSteps((step) => (step.name === gate ? [step, next] : [step]));
  }

  cameWith(file: FileForAgent): void {
    this.files.push(file);
  }

  /** The work as it was added, with its agent on the first step. */
  get work(): Work {
    if (this.made === null) {
      this.made = this.added();
      this.made.begin(this.files);
    }
    return this.made;
  }

  private changesSteps(change: (step: Step) => Step[]): void {
    const { flow } = this.order;
    const stages = flow.stages.map((stage) => ({ ...stage, steps: stage.steps.flatMap(change) }));
    this.is({ flow: { ...flow, stages } });
  }

  private added(): Work {
    const ids = new NumberedIds();
    const clock = new TickingClock();
    return new Work(new NewWork(ids, clock).record(this.order, WORKSPACE), {
      transcript: this.transcript,
      followUps: this.followUps,
      places: this.places,
      instructions: this.instructions,
      clock,
      ids,
    });
  }

  /**
   * The work itself, as its agent is told of it when it has to go on without the session it had. A runtime
   * tells it that before anything else.
   */
  takenOver(): Instruction {
    const { record } = this.work;
    const place = record.position === null ? null : this.work.place;
    return this.instructions.toTakeOver(record, place, this.files);
  }

  /** Its agent hands each step over, until the work is on the one with this name. */
  comesTo(step: string): void {
    for (let moves = 0; moves < MOST_STEPS && this.step !== step; moves += 1) {
      this.work.handOver({ id: `handoff-${moves + 1}`, title: `${this.step}: done` });
    }
    if (this.step !== step) throw new Error(`The work never came to the step "${step}".`);
  }

  private get step(): string {
    return this.work.place.step.name;
  }

  /** Every instruction for its agent, as the agent's runtime gets it, the oldest first. */
  get instructed(): Instruction[] {
    return this.followUps.all.flatMap((followUp) =>
      followUp.kind === 'instruct' ? [followUp.instruction] : [],
    );
  }

  /** What its agent was told last, or could not be told. */
  get lastTold(): Instruction {
    const last = this.instructed.at(-1);
    if (last === undefined) throw new Error('Its agent was told nothing.');
    return last;
  }

  get placesHeld(): number {
    return this.places.running;
  }

  /** The next move is the one that the scenario is about: what it leaves to be done is `followed`. */
  looksFromHere(): void {
    this.seen = this.followUps.all.length;
  }

  /** What was left to be done by every move since `looksFromHere`, in its order. */
  get followed(): readonly FollowUp[] {
    return this.followUps.all.slice(this.seen);
  }
}
