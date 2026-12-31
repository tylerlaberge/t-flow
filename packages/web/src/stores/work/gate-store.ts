import type { Work } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { AttentionStore } from '../attention/attention-store';
import type { WaitingItem } from '../attention/waiting-item';
import type { LinkStore } from '../link/link-store';
import type { WorkReading } from '../works/work-reading';
import { type Outcome, placeOf, whatFollows } from './outcome';

/** The decision's two faces: the two choices, or the note that a request for changes needs. */
export type GateMode = 'open' | 'changes';

const asSentence = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`;

/**
 * The human's decision at a gate: approve, or request changes with a note. A step that is the
 * human's alone has one choice, to mark it done. It says where each choice leads before it is
 * made, and what happened after.
 */
export class GateStore {
  mode: GateMode = 'open';
  note = '';
  isBusy = false;
  /** Why the server refused the decision, in its words. */
  refusal: string | null = null;
  outcome: Outcome | null = null;
  /** Rises each time the note should take the focus. */
  noteCalls = 0;

  constructor(
    private readonly workId: string,
    private readonly api: Pick<TFlowApi, 'approve' | 'requestChanges'>,
    private readonly link: Pick<LinkStore, 'canAct'>,
    private readonly attention: Pick<AttentionStore, 'nextAfter'>,
    private readonly read: () => WorkReading | null,
    /** Keeps the Handoff tab open while the work moves on under it. */
    private readonly stayOnHandoff: () => void,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** True while the work stands at a step of the human's. */
  get isOpen(): boolean {
    return this.read()?.work.state === 'waiting';
  }

  /**
   * The outcome of the last decision. It is told until the work moves on from where the decision
   * left it, and gives way at once when that is a step of the human's own.
   */
  get said(): Outcome | null {
    const work = this.read()?.work;
    if (!work || !this.outcome || this.isOpen) return null;
    return placeOf(work) === this.outcome.at ? this.outcome : null;
  }

  get canAct(): boolean {
    return this.link.canAct && !this.isBusy;
  }

  /** The line over the title: which gate this is. */
  get kicker(): string {
    const reading = this.read();
    if (!reading) return '';
    return reading.hasHandoffToJudge
      ? `Handoff · ${reading.stageAndStep}`
      : `Your step · ${reading.work.step}`;
  }

  /** What the flow says of a step that is the human's alone. */
  get guidance(): string {
    return this.read()?.place?.step.guidance.trim() ?? '';
  }

  /** The stage a request for changes goes back to. `null`: this step cannot go back. */
  get returnStage(): string | null {
    const reading = this.read();
    const place = reading?.place;
    return place ? (reading?.shape.returnStageOf(place.step)?.name ?? null) : null;
  }

  private get nextCycle(): number {
    return (this.read()?.work.cycle ?? 1) + 1;
  }

  /** Where approving leads, after the word Approve: "starts TDD · Write the tests first." */
  get approveLeads(): string {
    const reading = this.read();
    const place = reading?.place;
    const next = place ? reading?.shape.after(place) : null;
    if (!next) return 'finishes the work.';
    if (next.step.by === 'human') return `moves on to ${next.step.name}, which is yours.`;
    return `starts ${next.stage.name} · ${next.step.name}.`;
  }

  /** Where a request for changes leads, after the words Request changes. */
  get changesLead(): string | null {
    return this.returnStage ? `returns to ${this.returnStage}, as cycle ${this.nextCycle}.` : null;
  }

  /** The same two as sentences of their own, for a pointer resting on each button. */
  get hints(): { approve: string; changes: string | null } {
    return {
      approve: asSentence(this.approveLeads),
      changes: this.changesLead && asSentence(this.changesLead),
    };
  }

  /** What asking for changes will do, split where the type changes weight. */
  get warning(): { back: string; cycle: string } {
    return { back: `back to ${this.returnStage}`, cycle: `cycle ${this.nextCycle}` };
  }

  get sendBackLabel(): string {
    return `Send back to ${this.returnStage}`;
  }

  /** A request for changes needs a note: the agent must know what to change. */
  get canSendBack(): boolean {
    return this.canAct && this.note.trim() !== '';
  }

  /** The way on to the next thing waiting, offered after a decision. */
  get next(): WaitingItem | null {
    return this.attention.nextAfter(this.workId);
  }

  writeNote(note: string): void {
    this.note = note;
  }

  /** The first press of Request changes: it asks for the note. */
  askForChanges(): void {
    this.mode = 'changes';
    this.noteCalls += 1;
  }

  /** Back to the two choices. The note is kept. */
  cancel(): void {
    this.mode = 'open';
  }

  /** Approves the open gate, or marks a step of the human's own as done. */
  approve(): Promise<void> {
    const note = this.note.trim();
    return this.decide('approved', 'Approved.', () =>
      this.api.approve(this.workId, note === '' ? undefined : note),
    );
  }

  sendBack(): Promise<void> {
    if (!this.canSendBack) return Promise.resolve();
    const back = this.returnStage;
    const cycle = this.nextCycle;
    return this.decide(
      'returned',
      `Sent back to ${back}.`,
      () => this.api.requestChanges(this.workId, this.note.trim()),
      () => `Cycle ${cycle} has started, opening with your note.`,
    );
  }

  /** Command and Enter: the choice in front of the human, in whichever face the decision shows. */
  commandEnter(): boolean {
    if (!this.isOpen || !this.canAct) return false;
    void (this.mode === 'changes' ? this.sendBack() : this.approve());
    return true;
  }

  private async decide(
    kind: Outcome['kind'],
    lead: string,
    ask: () => Promise<Work>,
    say: (work: Work) => string = whatFollows,
  ): Promise<void> {
    if (!this.isOpen || !this.canAct) return;
    const judged = this.read()?.work.handoff ?? null;
    this.stayOnHandoff();
    this.begin();
    try {
      const work = await ask();
      this.decided({ kind, lead, rest: say(work), judged, at: placeOf(work) });
    } catch (error) {
      this.refused(
        error instanceof ApiRefusal ? error.message : 'The server could not be reached.',
      );
    }
  }

  private begin(): void {
    this.isBusy = true;
    this.refusal = null;
  }

  private decided(outcome: Outcome): void {
    this.isBusy = false;
    this.outcome = outcome;
    this.mode = 'open';
    this.note = '';
  }

  private refused(message: string): void {
    this.isBusy = false;
    this.refusal = message;
  }
}
