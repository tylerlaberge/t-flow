import type { Transcript } from '../session/transcript.js';
import type { FollowUps } from './follow-ups.js';
import type { Instructions } from './instructions.js';
import type { Places } from './places.js';
import type { Standing } from './standing.js';

/**
 * The agent's hold on a piece of work: when it starts, waits in the queue, is paused, fails,
 * and is set going again. An agent needs one of the places agents run in; without one, the
 * work queues with what its agent will be told.
 */
export class AgentRun {
  constructor(
    private readonly standing: Standing,
    private readonly transcript: Transcript,
    private readonly followUps: FollowUps,
    private readonly places: Places,
    private readonly instructions: Instructions,
  ) {}

  private get record() {
    return this.standing.record;
  }

  /** The agent is needed, and will be told this: it starts now if it has or can get a place. */
  takeUp(briefing: string | null): void {
    this.record.briefing = briefing;
    if (this.standing.is('working') || this.places.free) this.start();
    else this.queue();
  }

  /**
   * Sets the agent going with the place it now has. It is told its briefing, unless it had
   * asked a question: then it goes back to waiting for the answer.
   */
  start(): void {
    if (this.record.question) {
      this.standing.become('asking');
      return;
    }
    this.standing.become('working');
    if (this.record.briefing === null) return;
    this.transcript.instruction(this.record.briefing);
    this.followUps.add({ kind: 'instruct', work: this.record.id, text: this.record.briefing });
    this.record.briefing = null;
  }

  /** Starts queued work at once, over the limit. */
  startNow(): void {
    this.standing.mustBe(['queued'], 'not_queued', 'Only queued work can be started now.');
    this.start();
  }

  pause(): void {
    this.standing.mustBe(
      ['working', 'asking'],
      'not_running',
      'Only work whose agent is running can be paused.',
    );
    this.cutOff();
    this.transcript.marker('paused');
    this.standing.become('paused');
  }

  /** Sets paused work going again, or work the server stopped in the middle of a command. */
  resume(): void {
    this.standing.mustBe(
      ['paused', 'interrupted'],
      'not_paused',
      'Only paused or interrupted work can be resumed.',
    );
    const place = this.standing.place;
    const wasCutOff = this.standing.is('interrupted');
    this.transcript.marker('resumed');
    if (wasCutOff) {
      const briefing = this.instructions.afterCutOff(place, this.record.command);
      this.record.command = null;
      this.record.resumed = true;
      this.takeUp(briefing);
    } else {
      this.takeUp(this.record.question ? null : this.instructions.afterPause(place));
    }
  }

  /** Stops what the agent is doing, at the human's word. The work then waits for a message. */
  interrupt(): void {
    this.standing.mustBe(
      ['working'],
      'not_running',
      'Only an agent that is working can be interrupted.',
    );
    this.cutOff();
    this.transcript.marker('interrupted');
  }

  /**
   * The agent stopped with an error. The work fails with it, unless the agent was only
   * answering a message at a gate: the gate is still the human's to decide.
   */
  fail(message: string): void {
    if (!this.standing.is('working', 'asking', 'waiting')) return;
    this.transcript.interruptRunningTools();
    this.record.command = null;
    this.transcript.marker('failed', message);
    if (this.standing.is('waiting')) return;
    this.record.question = null;
    this.record.failure = message;
    this.standing.become('failed');
  }

  retry(): void {
    this.standing.mustBe(['failed'], 'not_failed', 'Only failed work can be retried.');
    const failure = this.record.failure ?? 'an error';
    this.record.failure = null;
    this.transcript.marker('retried');
    this.takeUp(this.instructions.afterFailure(this.standing.place, failure));
  }

  /**
   * Picks the work up after the server stopped. An agent that was in the middle of a command
   * waits for the human: the command is not run again unasked. Any other agent goes on by
   * itself, and one that had asked still waits for its answer.
   */
  recover(): void {
    this.transcript.interruptRunningTools();
    // Work found interrupted by an earlier stop still waits, with the command it was cut off in.
    if (this.standing.is('interrupted')) return;
    const wasInACommand = this.record.command !== null;
    if (!this.standing.is('working') || !wasInACommand) this.record.command = null;
    if (!this.standing.is('working', 'asking')) return;
    this.transcript.marker('server-restarted');
    if (this.standing.is('working') && wasInACommand) {
      this.standing.become('interrupted');
      return;
    }
    this.record.resumed = true;
    if (this.standing.is('working')) {
      this.takeUp(this.instructions.afterRestart(this.record, this.standing.place));
    }
  }

  /** Ends the agent: its work is finished, or taken off the board. */
  dismiss(): void {
    this.followUps.add({ kind: 'dismiss', work: this.record.id });
  }

  private queue(): void {
    this.standing.become('queued');
    this.record.queueTicket ??= this.places.ticket();
  }

  /** Stops the agent where it is: its running tool calls are cut off. */
  private cutOff(): void {
    this.transcript.interruptRunningTools();
    this.record.command = null;
    this.followUps.add({ kind: 'interrupt', work: this.record.id });
  }
}
