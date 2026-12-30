import type { WorkState } from '@t-flow/contract';
import type { Instruction, ReachedLimit } from '../agents/agent-runtime.js';
import type { Transcript } from '../session/transcript.js';
import type { Clock } from '../system/clock.js';
import type { Workplace, Workspace } from '../workspace/workspace.js';
import type { FollowUps } from './follow-ups.js';
import type { Instructions } from './instructions.js';
import type { Places } from './places.js';
import type { Standing } from './standing.js';

const NOT_ANSWERED =
  'Claude’s usage limit is reached, so your message was not answered. Send it again once the limit has reset.';

/** The states in which there is an agent to pause, or work that would soon have one. */
export const CAN_BE_PAUSED: WorkState[] = ['working', 'asking', 'queued'];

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
    private readonly clock: Clock,
  ) {}

  private get record() {
    return this.standing.record;
  }

  /** The agent is needed, and will be told this: it starts now if it has or can get a place. */
  takeUp(briefing: Instruction | null): void {
    this.record.briefing = briefing;
    if (this.standing.is('working') || this.places.free) this.start();
    else this.queue();
  }

  /**
   * Sets the agent going with the place it now has. It is told its briefing, unless it had
   * asked a question: then it gets the answer, or goes back to waiting for it.
   */
  start(): void {
    const { question } = this.record;
    if (question?.answer !== undefined) {
      const { answer, entry: _entry, ...asked } = question;
      this.followUps.add({ kind: 'answer', work: this.record.id, question: asked, answer });
      this.record.question = null;
      this.standing.become('working');
      return;
    }
    if (question) {
      this.standing.become('asking');
      return;
    }
    this.standing.become('working');
    this.tellBriefing();
  }

  private tellBriefing(): void {
    const { briefing } = this.record;
    if (briefing === null) return;
    this.transcript.instruction(briefing.text);
    this.followUps.add({ kind: 'instruct', work: this.record.id, instruction: briefing });
    this.record.briefing = null;
  }

  /** Starts queued work at once, over the limit. */
  startNow(): void {
    this.standing.mustBe(['queued'], 'not_queued', 'Only queued work can be started now.');
    this.record.overLimit = this.places.running >= this.places.limit;
    this.start();
  }

  /**
   * The human answered. The agent goes on with that in the place it holds. Where more hold one than
   * there may be, the work queues with the answer, and goes on with it in its turn. Work that is paused,
   * or queues already, holds none: the answer is kept with its question until it is set going.
   */
  hasAnAnswer(): void {
    if (this.record.question?.answer === undefined || !this.standing.holdsAPlace) return;
    if (this.standing.keepsItsPlace) this.start();
    else this.queue();
  }

  /** Puts the work in the queue, with whatever its agent is to be told. */
  queue(): void {
    this.standing.queue();
  }

  /** Holds the work back until it is resumed, whether its agent is at it or it waits for one. */
  pause(): void {
    this.standing.mustBe(
      CAN_BE_PAUSED,
      'not_running',
      'Only work that an agent is on, or that waits for one, can be paused.',
    );
    if (!this.standing.is('queued')) this.cutOff();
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
    } else if (this.record.briefing !== null) {
      // Its agent has yet to hear this: the work was queued, or the agent could not be reached.
      this.takeUp(this.record.briefing);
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
   * Stops the call that the agent is in the middle of, so that it can read. One that is in none can already,
   * and nothing of its subagents is stopped then. Nor is there anything to stop where no agent is at work.
   */
  makesWay(): void {
    this.standing.mustBe(
      ['working', 'waiting', 'asking'],
      'not_running',
      'No agent is at work here to read the message now. It reads it when it is set going.',
    );
    if (this.record.command !== null) this.cutOff();
  }

  /**
   * Claude refused the agent, as it would any other: a limit of the plan is reached. The agent
   * keeps its place and waits, unless it was only answering a message at a gate.
   */
  reachedLimit(limit: ReachedLimit): void {
    const hold = this.places.close(limit, this.clock.now());
    if (!this.standing.is('working')) {
      this.fail(NOT_ANSWERED);
      return;
    }
    this.transcript.interruptRunningTools();
    this.record.command = null;
    if (this.record.planLimit !== 'waits') this.transcript.marker('limit-reached', hold.which);
    this.record.planLimit = 'waits';
  }

  /** The agent did something, so Claude has answered it: whatever limit held it up does no more. */
  gotThrough(): void {
    if (this.record.planLimit === null) return;
    this.record.planLimit = null;
    this.places.open();
  }

  /** The agent that waited was given something to read, and so tries whether Claude answers by now. */
  triesAgain(): void {
    if (this.record.planLimit === 'waits') this.record.planLimit = 'tries';
  }

  /** The limit has reset, or nobody can say and it is time to try. The agent that waited goes on. */
  goOnAfterLimit(sure: boolean): void {
    if (this.record.planLimit !== 'waits') return;
    this.transcript.marker('limit-reset', sure ? undefined : 'unsure');
    this.takeUp(this.instructions.afterLimit(this.standing.place));
  }

  /**
   * The agent stopped with an error. The work fails with it, unless the agent was only
   * answering a message at a gate: the gate is still the human's to decide, and they send the message
   * again. `untold`: what it was to be told, when it could not even be reached. Several such things may
   * come one after the other, and the first may find the work paused meanwhile: it is told all of it later.
   */
  fail(message: string, untold: Instruction | null = null): void {
    if (untold !== null && !this.standing.is('waiting')) this.couldNotHear(untold);
    if (!this.standing.is('working', 'asking', 'waiting')) return;
    this.transcript.interruptRunningTools();
    this.record.command = null;
    this.transcript.marker('failed', message);
    if (this.standing.is('waiting')) return;
    this.record.question = null;
    this.record.failure = message;
    this.standing.become('failed');
  }

  /** The agent has yet to be told this. It is once its work is set going again, or taken up. */
  couldNotHear(untold: Instruction): void {
    const { briefing } = this.record;
    this.record.briefing = briefing ? this.instructions.together(briefing, untold) : untold;
  }

  /**
   * Tries failed work again, where its agent can work now. With nothing to go on from it stays failed.
   */
  retry(workplace: Workplace): void {
    this.standing.mustBe(['failed'], 'not_failed', 'Only failed work can be retried.');
    this.transcript.marker('retried');
    if (workplace.kind === 'lost') {
      this.record.failure = workplace.why;
      this.transcript.marker('failed', workplace.why);
      return;
    }
    if (workplace.kind === 'anew') this.goTo(workplace.workspace);
    const { failure, briefing: untold } = this.record;
    this.record.failure = null;
    this.takeUp(
      this.instructions.afterFailure(this.standing.place, {
        failure: failure ?? 'an error',
        untold,
        workplace,
      }),
    );
  }

  /**
   * The human writes to the agent at a gate, and its worktree was made anew for that: it is told so before
   * it reads what they wrote. Work that has left the gate meanwhile stays where it is.
   */
  isAt(workplace: Workplace): void {
    if (workplace.kind !== 'anew' || !this.standing.is('waiting')) return;
    this.goTo(workplace.workspace);
    this.couldNotHear(this.instructions.ofNewWorktreeAtGate(workplace, this.standing.place));
    this.tellBriefing();
  }

  /** An agent that is still here is one of the old worktree. It is picked up again in the new one. */
  private goTo(workspace: Workspace): void {
    Object.assign(this.record, workspace);
    this.dismiss();
  }

  /**
   * The server stopped, and the worktree that the agent was in is not there any more. It is not set to
   * work somewhere else by itself: the human is told what is gone, and what there is to go on from.
   */
  lostItsWorktree(why: string): void {
    this.transcript.marker('server-restarted');
    this.fail(why);
  }

  /**
   * Picks the work up after the server stopped. An agent that was in the middle of a command
   * waits for the human: the command is not run again unasked. Any other agent goes on by
   * itself, also when a subagent of its own was in one, and one that had asked still waits for its
   * answer. The transcript says which it was: an earlier server may have kept a subagent's as the
   * agent's. `hasPlace`: whether there is a place for an agent that works. With none, it goes on in its
   * turn, with what it is to be told now.
   */
  recover(hasPlace: boolean): void {
    const command = this.transcript.runningTool();
    this.transcript.interruptRunningTools();
    // Work found interrupted by an earlier stop still waits, with the command it was cut off in.
    if (this.standing.is('interrupted')) return;
    // An agent that waited for a limit still does. It is told to go on once the limit has reset.
    if (this.record.planLimit === 'waits') {
      if (hasPlace) return;
      this.record.briefing = this.instructions.afterLimit(this.standing.place);
      this.queue();
      return;
    }
    this.record.command = this.standing.is('working') ? command : null;
    // A message at a gate that its agent could not hear is all that is left to do there.
    if (this.standing.is('waiting')) this.tellBriefing();
    if (!this.standing.is('working', 'asking')) return;
    this.transcript.marker('server-restarted');
    if (this.record.command !== null) {
      this.standing.become('interrupted');
      return;
    }
    this.record.resumed = true;
    if (!this.standing.is('working')) return;
    const briefing = this.instructions.afterRestart(this.record, this.standing.place);
    if (hasPlace) {
      this.takeUp(briefing);
      return;
    }
    this.record.briefing = briefing;
    this.queue();
  }

  /**
   * Ends the agent: its work is finished or taken off the board, or it is one of a worktree that is gone. It
   * can tell of nothing any more, so whatever it and its subagents were in the middle of is cut off here.
   */
  dismiss(): void {
    this.transcript.interruptRunningTools();
    this.record.command = null;
    this.followUps.add({ kind: 'dismiss', work: this.record.id });
  }

  /** Stops the agent where it is: its running tool calls are cut off. */
  private cutOff(): void {
    this.transcript.interruptRunningTools();
    this.record.command = null;
    this.followUps.add({ kind: 'interrupt', work: this.record.id });
  }
}
