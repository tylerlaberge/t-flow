import type {
  Answer,
  AskedCall,
  Attachment,
  ContextUsage,
  Link,
  Models,
  PlanUsage,
  Question,
  QuestionOption,
  Usage,
} from '@t-flow/contract';

// The port between T-Flow and whatever runs its agents. T-Flow knows an agent only through
// these three classes: a runtime that starts agents, a session to speak to one, and a listener
// that hears what it reports. Claude fits it through the Agent SDK, and a puppet fits it for tests.

/** What the shell of an agent is given besides what the server itself has. */
export interface AgentShell {
  environment: Record<string, string>;
  /** A file of shell commands that is read before each command the agent runs. */
  startup: string;
}

/** The work an agent is started on, and the worktree it works in. */
export interface AgentAssignment {
  /** The id of the piece of work. */
  work: string;
  title: string;
  /** The folder the agent works in: the work's own git worktree. */
  worktree: string;
  /** The model the agent runs with, by id or alias. `null`: the runtime picks. */
  model: string | null;
  /**
   * What the work has cost so far, every earlier run of its agent counted. A runtime whose own
   * count starts again when an agent is picked up goes on from here, so that `used` stays a total.
   */
  usage: Usage;
  /**
   * The work itself, for an agent that was picked up and turns out to have no session to go on from. A
   * runtime then tells it this first. It says how the work stands when it is read.
   */
  readonly introduction: Instruction;
  /** Left out when there is nothing to give. */
  shell?: AgentShell | undefined;
}

/** A file T-Flow keeps that an agent may read: an attachment of the work, or of a message. */
export interface FileForAgent {
  name: string;
  /** Where it is on disk. */
  path: string;
}

/** Something T-Flow tells an agent: its step, why it is back, that it was paused. */
export interface Instruction {
  text: string;
  /**
   * Whether it holds words that neither T-Flow nor the human wrote: a command the agent ran, an
   * error. A runtime passes such a text on to be read and no more: nothing in it may work
   * as if it had been typed.
   */
  holdsOutsideText: boolean;
}

/** A message of the human's, as it reaches an agent. */
export interface MessageForAgent {
  text: string;
  files: FileForAgent[];
}

/** A tool call an agent has started. */
export interface ToolCallStarted {
  /** The runtime's own id of the call, by which it reports its end and the calls made inside it. */
  call: string;
  /** The tool's name, as Claude Code names it: Bash, Read, Edit, Agent. */
  tool: string;
  /** What it is called with, in a line: a command, a path, a pattern. */
  title: string;
  /** The `call` of the running subagent call this one is made inside, or `null`. */
  parent: string | null;
}

/** How a tool call ended. */
export interface ToolCallFinished {
  call: string;
  /** Its outcome in a few words: `exit 0 · 47 passed`. */
  result: string | null;
  output: string | null;
  /** A unified diff, for a tool that changed a file. */
  diff: string | null;
  failed: boolean;
}

/** One line of an agent's todo list. */
export interface Todo {
  text: string;
  state: 'done' | 'current' | 'pending';
}

/** What an agent hands over to finish its step. */
export interface HandoffDraft {
  title: string;
  /** One line for the board. */
  brief: string | null;
  /** Markdown. */
  summary: string;
  links: Link[];
  /** Files of the agent's worktree to attach, by their path in it. */
  attachments: string[];
}

/** A file of its worktree that an agent attaches to the work. */
export interface AttachmentDraft {
  /** Its path in the worktree. */
  path: string;
  caption: string | null;
}

/** A question an agent asks the human, or a permission it needs for a tool call. */
export interface QuestionDraft {
  kind: 'question' | 'permission';
  question: string;
  detail: string | null;
  options: QuestionOption[];
  /** For a permission: the rest of the call that would be allowed. */
  call?: AskedCall | undefined;
  /**
   * What the runtime needs to know its question by when the answer comes to a later server.
   * T-Flow keeps it with the question, gives it back with the answer, and shows it to nobody.
   */
  reference?: string | undefined;
}

/** A question as T-Flow kept it, with the reference its runtime gave it. */
export interface KeptQuestion extends Question {
  reference?: string | undefined;
}

/** A limit of the human's plan that is reached, as far as the runtime can say. */
export interface ReachedLimit {
  /** `null`: it cannot say which. */
  which: '5-hour' | 'weekly' | null;
  /** When it resets. `null`: it cannot say. */
  resetsAt: string | null;
}

/** Whether agents can run here, in a line for the checks at start-up. */
export interface RuntimeCheck {
  ok: boolean;
  text: string;
}

/**
 * What an agent reports while it works. A runtime calls these as things happen, in order, and
 * each returns once T-Flow has saved the report.
 *
 * `handedOver`, `named`, `attached` and `asked` may be refused: they reject with a `Refusal` whose
 * message the runtime passes back to its agent, so that the agent can put it right.
 */
export abstract class AgentListener {
  /** The agent wrote a line of prose. */
  abstract said(text: string): Promise<void>;
  /** The agent thought for this long. */
  abstract thought(seconds: number, text: string | null): Promise<void>;
  abstract toolStarted(call: ToolCallStarted): Promise<void>;
  abstract toolFinished(call: ToolCallFinished): Promise<void>;
  /**
   * The call with this id can get no result any more: whatever made it is over, the agent's turn or a
   * subagent. A runtime need not tell it of calls that T-Flow itself cut short with `interrupt`.
   */
  abstract toolCutOff(call: string): Promise<void>;
  /** The agent rewrote its todo list. */
  abstract planned(todos: Todo[]): Promise<void>;
  /** The agent handed its step over, which ends its turn. */
  abstract handedOver(handoff: HandoffDraft): Promise<void>;
  /** The agent gave its work a title, having read what the work is. */
  abstract named(title: string): Promise<void>;
  /** The agent attached a file of its worktree to the work. */
  abstract attached(file: AttachmentDraft): Promise<Attachment>;
  /**
   * The agent asked the human, and waits for `AgentSession.answer`. Gives the question as
   * T-Flow keeps it, with the id its answer will name. One question is open at a time: a second
   * is refused until the first is answered.
   */
  abstract asked(question: QuestionDraft): Promise<Question>;
  /**
   * The agent ended its turn without handing over, and has nothing more to read. A runtime
   * does not report the end of a turn that T-Flow itself cut short with `interrupt`, nor one
   * that is followed at once by something T-Flow already told the agent, nor one after which the
   * agent waits for something it started itself.
   */
  abstract stopped(): Promise<void>;
  /** The agent works again without having been told anything: what it had started has ended. */
  abstract wentOn(): Promise<void>;
  /**
   * The agent's turn ended because a limit of the human's plan is reached. It can go on once the
   * limit has reset, and is then told so.
   */
  abstract reachedLimit(limit: ReachedLimit): Promise<void>;
  /**
   * The agent stopped with an error it cannot recover from. `untold`: what it was to be told, when it could
   * not even be reached.
   */
  abstract failed(message: string, untold?: Instruction): Promise<void>;
  /** The agent had no session to go on from, and began a new one. It was told this first. */
  abstract startedOver(told: string): Promise<void>;
  /**
   * It was not told this, since no agent runs in its repository now, and is once one does again. T-Flow
   * itself says so, and no runtime.
   */
  abstract couldNotHear(untold: Instruction): Promise<void>;
  /**
   * The agent says which model it runs with, by its id: on its first turn, and whenever that
   * changes. It may be another than was asked for.
   */
  abstract runsWith(model: string): Promise<void>;
  /** What the work has cost so far, in all: `AgentAssignment.usage` and what the agent spent since. */
  abstract used(usage: Usage): Promise<void>;
  /** How full the agent's context is now. It falls when the agent makes room in it. */
  abstract fillsContext(context: ContextUsage): Promise<void>;
  /**
   * What must be stored of the agent to pick it up again has changed: this is its reference
   * now. A runtime tells it whenever it would pick the agent up differently than before.
   */
  abstract noted(reference: string): Promise<void>;
}

/**
 * One agent, at work on one piece of work. T-Flow speaks to it through this, in order: each
 * call returns once the agent has been given the words, not once it has acted on them.
 */
export abstract class AgentSession {
  /**
   * What T-Flow stores to pick this agent up again after a restart, with
   * `AgentRuntime.resume`. It is known as soon as the session exists, and T-Flow stores it
   * then. A runtime may keep in it whatever it must remember of the session: when that
   * changes, it tells the new reference with `AgentListener.noted`.
   */
  abstract readonly reference: string;

  /** Tells the agent something of T-Flow's own. */
  abstract instruct(instruction: Instruction): Promise<void>;
  /** Passes on a message of the human's. */
  abstract tell(message: MessageForAgent): Promise<void>;
  /**
   * Answers a question or a permission request that the agent reported with `asked`. After a
   * restart the agent no longer waits on it in memory: the runtime then tells it the question
   * and the answer anew.
   */
  abstract answer(question: KeptQuestion, answer: Answer): Promise<void>;
  /** Stops what the agent is doing now. It stays, to be told more. */
  abstract interrupt(): Promise<void>;
  /**
   * Ends the agent for good: its process and whatever it holds. It may be in the middle of a call
   * to T-Flow, as when it hands over the last step, so nothing that call waits for may wait for this.
   */
  abstract stop(): Promise<void>;
}

/** A text T-Flow wants written, by no agent and for no piece of work: a flow. */
export interface WritingRequest {
  /** Everything the writer is told. It has no tools, and reads no file of the repository. */
  text: string;
  /** The model to write it, by id or alias. `null`: the runtime picks. */
  model: string | null;
}

/** What runs agents: Claude through the Agent SDK, or puppets that a test drives. */
export abstract class AgentRuntime {
  /** Whether agents can run here, for the checks at start-up. */
  abstract check(): Promise<RuntimeCheck>;
  /**
   * The models an agent can be started with, and the one it gets when the assignment names
   * none. Both are empty when the runtime cannot say: a model can still be named. `directory`: the
   * repository it would work in, or `null` for no one in particular.
   */
  abstract models(directory: string | null): Promise<Models>;
  /**
   * Tells how much is used of the limits that every agent counts against: soon after this is
   * called, and again as it moves. `null` when there are none, or the runtime cannot say. Gives
   * what ends it.
   */
  abstract followPlan(told: (usage: PlanUsage | null) => void): () => void;
  /**
   * Has a text written, and gives it once it is whole. When it cannot be, it rejects with a
   * `Refusal` whose message says why to the human. `until` is aborted when nobody waits for the
   * text any more: the writer then stops.
   */
  abstract write(request: WritingRequest, until: AbortSignal): Promise<string>;
  /** Starts a new agent on a piece of work. It does nothing until it is told something. */
  abstract start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession>;
  /**
   * Picks up the agent that an earlier server started, from the reference that server stored.
   * The agent remembers what it did, and waits to be told how to go on.
   */
  abstract resume(
    assignment: AgentAssignment,
    reference: string,
    listener: AgentListener,
  ): Promise<AgentSession>;
}
