import type { FileForAgent, Instruction } from '../agents/agent-runtime.js';
import { Refusal } from '../errors/refusal.js';
import type { Place } from '../flows/flow-course.js';
import type { Transcript } from '../session/transcript.js';
import type { AgentRun } from './agent-run.js';
import type { FollowUps } from './follow-ups.js';
import type { Instructions } from './instructions.js';
import type { Standing } from './standing.js';

/**
 * The way of a piece of work through its flow: a step at a time, stopping at each step of the
 * human's, and back to an earlier stage when the human asks for changes. Nothing here knows a
 * stage or a step by name.
 */
export class Journey {
  constructor(
    private readonly standing: Standing,
    private readonly transcript: Transcript,
    private readonly run: AgentRun,
    private readonly followUps: FollowUps,
    private readonly instructions: Instructions,
  ) {}

  private get record() {
    return this.standing.record;
  }

  /** Puts new work on the first step of its flow. `files` came with the work. */
  begin(files: readonly FileForAgent[]): void {
    this.transcript.marker('added');
    const first = this.standing.course.first;
    this.arriveAt(first, this.instructions.toBegin(this.record, first, files));
  }

  /** The agent hands its step over. A step of the human's after it is a gate on what was handed over. */
  handOver(handoff: { id: string; title: string }): void {
    this.standing.mustBe(
      ['working'],
      'not_working',
      'Only an agent that is working on a step can hand it over.',
    );
    this.transcript.handoff(handoff.id, handoff.title);
    const next = this.standing.completeStep();
    this.record.gateHandoff = next?.step.by === 'human' ? handoff.id : null;
    if (next) this.arriveAt(next, this.instructions.toGoOn(next));
    else this.finish();
  }

  /** The human completes their step. Gives the handoff they judged, if the step was a gate on one. */
  approve(note: string | null): string | null {
    this.standing.mustBe(['waiting'], 'not_waiting', 'No step of yours is open on this work.');
    const gate = this.standing.place;
    const judged = this.record.gateHandoff;
    this.transcript.marker('approved', note, judged);
    const next = this.standing.completeStep();
    this.record.gateHandoff = null;
    if (next) this.arriveAt(next, this.instructions.afterApproval(next, gate.step.name, note));
    else this.finish();
    return judged;
  }

  /**
   * The human asks for changes at a gate: the work goes back to the stage the gate names, as
   * the next cycle. Gives the handoff that was judged.
   */
  requestChanges(note: string): string | null {
    const why = note.trim();
    if (!why)
      throw new Refusal('note_required', 'Say what to change: a request for changes needs a note.');
    this.standing.mustBe(
      ['waiting'],
      'not_waiting',
      'Changes can only be requested at an open gate.',
    );
    const gate = this.standing.place;
    const back = this.standing.course.returnFrom(gate);
    if (!back) {
      throw new Refusal('cannot_go_back', `"${gate.step.name}" never sends work back.`);
    }
    const judged = this.record.gateHandoff;
    this.transcript.marker('changes-requested', why, judged);
    this.record.sentBack = {
      from: gate.step.name,
      to: back.stage.name,
      inCycle: this.record.cycle,
    };
    this.record.gateHandoff = null;
    this.standing.goBackTo(back);
    this.arriveAt(
      back,
      this.instructions.afterChanges(back, gate.step.name, why, this.record.cycle),
    );
    return judged;
  }

  /** The work comes to a step: the human's is waited on, the agent's is taken up by its agent. */
  private arriveAt(place: Place, briefing: Instruction): void {
    this.standing.arriveAt(place);
    if (place.step.by === 'human') {
      this.standing.become('waiting');
      return;
    }
    this.transcript.marker('step-started');
    this.run.takeUp(briefing);
  }

  /**
   * The work is taken off the board before its end: its agent goes, and its worktree. Its
   * branch goes too, unless something was committed on it.
   */
  abandon(): void {
    this.run.dismiss();
    this.giveUpWorktree(true);
  }

  /** The last step is complete: the agent goes, and so does the worktree. The branch stays. */
  private finish(): void {
    this.standing.finish();
    this.transcript.marker('done');
    this.run.dismiss();
    this.giveUpWorktree(false);
  }

  private giveUpWorktree(discardBranch: boolean): void {
    const { id: work, branch, worktree, baseCommit } = this.record;
    if (worktree === null) return;
    this.record.worktree = null;
    const workspace = { branch, worktree, baseCommit };
    this.followUps.add({ kind: 'release-worktree', work, workspace, discardBranch });
  }
}
