import type { Answer, ContextUsage, Question, Usage, WorkLink, WorkState } from '@t-flow/contract';
import type {
  FileForAgent,
  Instruction,
  QuestionDraft,
  ReachedLimit,
  Todo,
  ToolCallFinished,
  ToolCallStarted,
} from '../agents/agent-runtime.js';
import { Refusal } from '../errors/refusal.js';
import type { Place } from '../flows/flow-course.js';
import type { Transcript } from '../session/transcript.js';
import type { Clock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Workplace } from '../workspace/workspace.js';
import { AgentRun } from './agent-run.js';
import { Exchange, type MessageToRead } from './exchange.js';
import type { FollowUps } from './follow-ups.js';
import type { Instructions } from './instructions.js';
import { Journey } from './journey.js';
import type { Places } from './places.js';
import { Standing } from './standing.js';
import type { OpenQuestion, WorkRecord } from './work-record.js';
import { titleFromAgent } from './work-title.js';

const INTERRUPTED = 'You interrupted the agent. It waits for your next message.';
const STOPPED_WITHOUT_A_WORD =
  'The agent stopped before its step was done. It waits for your reply.';

/** What a piece of work acts through: its transcript, what follows its moves, and the places. */
export interface WorkSurroundings {
  transcript: Transcript;
  followUps: FollowUps;
  places: Places;
  instructions: Instructions;
  clock: Clock;
  ids: IdGenerator;
}

/**
 * One piece of work, and every rule of what may happen to it. It moves through its flow
 * (`Journey`), its agent holds it or not (`AgentRun`), and agent and human talk (`Exchange`).
 * A rule that is broken is refused with a `Refusal`; nothing here reaches outside the record.
 */
export class Work {
  private readonly standing: Standing;
  private readonly journey: Journey;
  private readonly run: AgentRun;
  private readonly exchange: Exchange;

  constructor(
    readonly record: WorkRecord,
    around: WorkSurroundings,
  ) {
    const { transcript, followUps, places, instructions } = around;
    this.standing = new Standing(record, places, around.clock);
    this.run = new AgentRun(
      this.standing,
      transcript,
      followUps,
      places,
      instructions,
      around.clock,
    );
    this.journey = new Journey(this.standing, transcript, this.run, followUps, instructions);
    this.exchange = new Exchange(this.standing, transcript, followUps, around.ids);
  }

  get id(): string {
    return this.record.id;
  }

  get state(): WorkState {
    return this.record.state;
  }

  /** The step the work is on. Finished work is on none, and asking refuses. */
  get place(): Place {
    return this.standing.place;
  }

  /** The stage a file added now belongs to: the one the work is in, or its last once done. */
  get stageNow(): string {
    const place = this.record.position === null ? this.standing.course.last : this.place;
    return place.stage.name;
  }

  // Through the flow

  /** Puts the work, just added, on its first step. `files` came with it. */
  begin(files: readonly FileForAgent[]): void {
    this.journey.begin(files);
  }

  handOver(handoff: { id: string; title: string }): void {
    this.run.gotThrough();
    this.journey.handOver(handoff);
  }

  /** Gives the handoff that was judged, if there was one. */
  approve(note: string | null): string | null {
    return this.journey.approve(note);
  }

  /** Gives the handoff that was judged, if there was one. */
  requestChanges(note: string): string | null {
    return this.journey.requestChanges(note);
  }

  // The agent's hold on it

  /** Gives queued work the place that came free. */
  start(): void {
    this.run.start();
  }

  startNow(): void {
    this.run.startNow();
  }

  pause(): void {
    this.run.pause();
  }

  resume(): void {
    this.run.resume();
  }

  interrupt(): void {
    this.run.interrupt();
    this.exchange.awaitsReply(INTERRUPTED);
  }

  /** `workplace`: where its agent can work now. */
  retry(workplace: Workplace = { kind: 'there' }): void {
    this.run.retry(workplace);
  }

  /** Where its agent is from now on, whom the human writes to at a gate. */
  isAt(workplace: Workplace): void {
    this.run.isAt(workplace);
  }

  /** `untold`: what its agent was to be told, when it could not even be reached. */
  fail(message: string, untold: Instruction | null = null): void {
    this.run.fail(message, untold);
  }

  /** No agent runs in its repository now, so its own was not told this. It is once the work is taken up. */
  couldNotHear(untold: Instruction): void {
    this.run.couldNotHear(untold);
  }

  /** Its agent was at it when the server stopped, and has no worktree to go on in. */
  lostItsWorktree(why: string): void {
    this.run.lostItsWorktree(why);
  }

  /** Its agent goes on in a new session, and was told this to begin with. */
  startsOver(told: string): void {
    this.exchange.startsOver(told);
  }

  /** Claude refused its agent: a limit of the plan is reached. */
  reachedLimit(limit: ReachedLimit): void {
    this.run.reachedLimit(limit);
  }

  /** Sets the agent going again, if it waited for a limit. `sure`: the limit is known to have reset. */
  goOnAfterLimit(sure: boolean): void {
    this.run.goOnAfterLimit(sure);
  }

  /** Picks the work up after the server stopped. `hasPlace`: whether there is one for an agent at work. */
  recover(hasPlace = true): void {
    this.run.recover(hasPlace);
  }

  /** The work leaves the board: its agent goes, with the place it held, and its worktree. */
  leave(): void {
    this.standing.vacate();
    this.journey.abandon();
  }

  // Between agent and human

  says(text: string): void {
    this.run.gotThrough();
    this.exchange.says(text);
  }

  thinks(seconds: number, text: string | null): void {
    this.run.gotThrough();
    this.exchange.thinks(seconds, text);
  }

  plans(todos: Todo[]): void {
    this.exchange.plans(todos);
  }

  startsTool(call: ToolCallStarted): void {
    this.run.gotThrough();
    this.exchange.startsTool(call);
  }

  finishesTool(call: ToolCallFinished): void {
    this.exchange.finishesTool(call);
  }

  /** Nothing can come any more of the call that its runtime knows by this id. */
  cutsOffTool(call: string): void {
    this.exchange.cutsOffTool(call);
  }

  /** Gives the question as it is kept, with its id. */
  asks(question: QuestionDraft): Question {
    this.run.gotThrough();
    return this.exchange.asks(question);
  }

  /** The agent ended its turn. On a step of its own that leaves the work waiting for a reply. */
  agentStopped(): void {
    this.exchange.endsItsTurn();
    if (this.state !== 'working') return;
    this.run.gotThrough();
    this.exchange.awaitsReply(this.record.said ?? STOPPED_WITHOUT_A_WORD);
  }

  /** The agent that had stopped works again by itself: nobody need reply to it any more. */
  agentWentOn(): void {
    this.exchange.needsNoReply();
  }

  openQuestion(): OpenQuestion {
    return this.exchange.openQuestion();
  }

  answer(answer: Answer): void {
    this.exchange.answer(answer);
    this.run.hasAnAnswer();
  }

  /**
   * There is something for its agent to read. An agent that stopped and waited for just that goes on
   * with it, or queues for a place to do so.
   */
  hasMail(): void {
    if (this.state === 'asking' && !this.canRead) this.run.queue();
  }

  get canRead(): boolean {
    return this.exchange.canRead;
  }

  /** The human will not wait for the call that its agent is in the middle of: it reads what they wrote now. */
  makesWayForMail(): void {
    this.run.makesWay();
  }

  read(message: MessageToRead): void {
    this.exchange.read(message);
    this.run.hasAnAnswer();
    this.run.triesAgain();
  }

  // Facts its agent reports

  /** Takes the agent's total so far, and gives what it spent since it last reported. */
  reportUsage(total: Usage): Usage {
    const before = this.record.usage;
    this.record.usage = total;
    return {
      inputTokens: Math.max(0, total.inputTokens - before.inputTokens),
      outputTokens: Math.max(0, total.outputTokens - before.outputTokens),
      costUsd: Math.max(0, total.costUsd - before.costUsd),
    };
  }

  /** The model its agent says it runs with. */
  runsWith(model: string): void {
    this.record.modelRunning = model;
  }

  /** How full its agent's context is, as the agent says. */
  fillsContext(context: ContextUsage): void {
    this.record.context = context;
  }

  /**
   * Its agent has read what the work is, and gives it a title. Work that the human described has the one
   * they gave it.
   */
  isNamed(title: string): void {
    if (this.record.source.kind === 'described') {
      throw new Refusal(
        'named_by_human',
        'The human described this work, and its first line is its title. Only work that came from a link gets one from its agent.',
      );
    }
    this.record.title = titleFromAgent(title);
  }

  /** Links it to what its agent handed over, after what it has. A link that it has stays where it is. */
  isLinkedTo(links: readonly WorkLink[]): void {
    for (const link of links) {
      if (this.record.links.some((had) => isSameLink(had, link))) continue;
      this.record.links = [...this.record.links, link];
    }
  }
}

/** The sites T-Flow knows take an address however its letters are written. Another may not. */
function isSameLink(one: WorkLink, other: WorkLink): boolean {
  if (one.site === null || other.site === null) return one.url === other.url;
  return one.url.toLowerCase() === other.url.toLowerCase();
}
