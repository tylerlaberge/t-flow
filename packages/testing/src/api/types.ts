// What T-Flow's API answers with, as the tests read it. These shapes are the contract the tests
// pin: the server's own types replace them once it exists.

/** Who does a step: the agent, or the human at a gate. */
export type Actor = 'agent' | 'human';

export interface Step {
  id: string;
  name: string;
  by: Actor;
  /** What the agent is told at this step, or what the human judges. */
  guidance: string;
  /** For a human's step: the id of the stage a request for changes returns to. `null`: it cannot go back. */
  changesReturnTo: string | null;
}

export interface Stage {
  id: string;
  name: string;
  steps: Step[];
}

export interface Flow {
  id: string;
  name: string;
  description: string;
  default: boolean;
  /** What its work is given as: a link, or a description in the human's own words. */
  input: 'link' | 'description';
  /** The model its work runs with, as the file writes it: `haiku`. `null`: the flow names none. */
  model: string | null;
  stages: Stage[];
}

export interface Flows {
  /** The flows file, as it is named to the developer: `~/.t-flow/flows.yaml`. */
  file: string;
  flows: Flow[];
  /** Set when the file on disk is not valid. `flows` is then the last valid reading. */
  problem: { message: string; issues: string[] } | null;
}

/** What Claude is asked to write a flow from. */
export interface DescribedFlow {
  /** The flow in the human's own words. */
  description: string;
  /** For a draft the human wants changed: the draft as it is, and what to change in it. */
  revises?: { yaml: string; changes: string };
}

/** A flow Claude wrote that is in no file yet: for the human to look at, change or add. */
export interface FlowDraft {
  /** The flow as it would be written: a flows file that holds this one flow. */
  yaml: string;
  /** The same flow, read as any flow of the file is. */
  flow: Flow;
}

/**
 * Where a piece of work stands.
 * - `queued`: waits for a free agent.
 * - `working`: its agent is working on a step.
 * - `waiting`: a human's step is open: a gate.
 * - `asking`: its agent asked a question, needs a permission, or stopped and waits for a reply.
 * - `paused`: the human paused it.
 * - `interrupted`: the server stopped while its agent ran a command, and it waits to be resumed.
 * - `failed`: its agent stopped with an error.
 * - `done`: its last step is complete.
 */
export type WorkState =
  'queued' | 'working' | 'waiting' | 'asking' | 'paused' | 'interrupted' | 'failed' | 'done';

export type StepState = 'not-started' | Exclude<WorkState, 'done'> | 'done';

/** One step of the work's flow, in the current cycle. */
export interface StepProgress {
  stage: string;
  step: string;
  by: Actor;
  state: StepState;
  /** When it began and was completed in the current cycle. `null`: it has not. */
  startedAt: string | null;
  endedAt: string | null;
}

/** A model an agent can run with, as Claude Code offers it to the account that is signed in. */
export interface Model {
  /** Its exact id, which always means this model: `claude-haiku-5-5`. */
  id: string;
  /** A short name for the newest of its kind, which names this model now: `haiku`. `null`: it has none. */
  alias: string | null;
  /** `Haiku 5.5` */
  name: string;
  /** What it is good for, in a line. */
  description: string;
}

export interface Models {
  /**
   * What an agent runs with when neither its work nor its flow names a model: the one of the
   * settings, or else the one Claude Code picks by itself. `null`: Claude Code did not say.
   */
  default: string | null;
  models: Model[];
}

/** The model of a piece of work: the one asked for, and the one its agent runs with. */
export interface WorkModel {
  /** As it was written: an id or an alias. `null`: nobody named one, so Claude Code picks. */
  asked: string | null;
  /** Who named it: you with the work, its flow, or the settings. */
  askedBy: 'you' | 'flow' | 'settings' | null;
  /** The id of the model the agent says it runs with. `null` until its first turn. */
  running: string | null;
}

export interface Link {
  label: string;
  url: string;
}

export interface Attachment {
  id: string;
  name: string;
  mediaType: string;
  size: number;
  /** Who added it. */
  by: 'you' | 'agent';
  /** The stage the work was in when it was added: its last, for finished work. `null`: it came with the work. */
  stage: string | null;
  cycle: number;
  caption: string | null;
  /** Where its bytes are served. */
  url: string;
}

/** What an agent hands over when it finishes a step. */
export interface Handoff {
  id: string;
  cycle: number;
  stage: string;
  /** The agent's step that produced it. */
  step: string;
  title: string;
  /** One line for the board. */
  brief: string | null;
  /** Markdown. */
  summary: string;
  links: Link[];
  attachments: Attachment[];
  /** What the human decided at the gate it opened. `null`: not decided, or no gate followed. */
  decision: { kind: 'approved' | 'changes-requested'; note: string | null } | null;
}

export interface Question {
  id: string;
  /** `reply`: the agent stopped without handing over, and waits for a message. */
  kind: 'question' | 'permission' | 'reply';
  question: string;
  detail: string | null;
  options: { label: string; description: string | null }[];
  /** What a permission would allow beyond its one line, and why Claude Code asks. */
  call?: AskedCall;
}

/** A text of a call that an agent asks to be allowed. `more`: how many characters of it were left out. */
export interface Excerpt {
  text: string;
  more: number;
}

/** The whole of a call that an agent asks to be allowed, as far as its one line does not tell it. */
export interface AskedCall {
  removes: Excerpt | null;
  adds: Excerpt | null;
  /** Whatever else it is made with, as JSON. */
  rest: string | null;
  reason: string | null;
  blockedPath: string | null;
}

/** What work came from: the human's words, or a link, which is then the first of its links. */
export type WorkSource = { kind: 'described' } | { kind: 'link'; url: string };

/** A link of a piece of work: what it came from, or what its agent handed over. */
export interface WorkLink {
  url: string;
  /** `ticket`: an issue. `change`: a pull or merge request. `page`: anything T-Flow does not know. */
  kind: 'ticket' | 'change' | 'page';
  site: 'github' | 'gitlab' | 'jira' | null;
  /** What it is called there: `#412`, `PR #441`, `MR !34`, `PAY-123`. A page: its label, or its host. */
  name: string;
}

export interface Work {
  id: string;
  /** The repository it is in, by the id T-Flow has for it: `switchyard`. */
  repository: string;
  title: string;
  description: string;
  /** What the human added for the agent when adding the work. */
  note: string | null;
  source: WorkSource;
  /** Everything it is linked to, the first linked first: any number of tickets, changes and pages. */
  links: WorkLink[];
  /** The flow as it was when the work was added. */
  flow: Flow;
  state: WorkState;
  /** True when the next move is the human's: a gate, a question, a failure, an interrupted command. */
  needsYou: boolean;
  /** 1 at first. Each request for changes starts the next. */
  cycle: number;
  /** The name of the current stage and step. Both `null` once the work is done. */
  stage: string | null;
  step: string | null;
  steps: StepProgress[];
  /** The last request for changes: the gate it was made at and the stage it returned to. */
  sentBack: { from: string; to: string; inCycle: number } | null;
  /** One line on what is happening now. */
  live: string | null;
  /** 1 for the next to start. `null` when not queued. */
  queuePosition: number | null;
  /** True once the work was picked up again after the server stopped. */
  resumed: boolean;
  failure: string | null;
  /** The open question, when the work is `asking`. */
  question: Question | null;
  /** What the agent handed over for the open gate, when the work is `waiting` on one. */
  handoff: Handoff | null;
  branch: string;
  /** `null` once the work is done or removed. */
  worktree: string | null;
  attachments: number;
  model: WorkModel;
  usage: Usage;
  /** How full the agent's context is. `null` until the agent has said it. */
  context: ContextUsage | null;
  /** The heavy commands its agent has started, which run or wait for a turn. */
  heavy: HeavyCommand[];
}

/** A command of the kind the settings let only so many run of at once. */
export interface HeavyCommand {
  /** As it was called: `moon check --all`. */
  command: string;
  state: 'running' | 'waiting';
}

/** How much of what an agent can hold in mind at once is taken. */
export interface ContextUsage {
  tokens: number;
  /** How many tokens fit. */
  window: number;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

interface EntryBase {
  id: string;
  /** Rises by one with each entry of a piece of work. */
  seq: number;
  cycle: number;
  stage: string | null;
  step: string | null;
}

/** One line of a session's transcript. */
export type Entry = EntryBase &
  (
    | { kind: 'instruction'; text: string }
    | { kind: 'message'; text: string; attachments: Attachment[] }
    | { kind: 'text'; text: string }
    | { kind: 'thinking'; seconds: number; text: string | null }
    | {
        kind: 'tool';
        tool: string;
        /** What it was called with, in a line: a command, a path, a pattern. */
        title: string;
        state: 'running' | 'done' | 'failed' | 'interrupted';
        /** Its outcome in a few words: `exit 1 · 2 failed, 9 passed`. */
        result: string | null;
        output: string | null;
        /** A unified diff, for a tool that changed a file. */
        diff: string | null;
        /** The entry of the subagent call this call was made inside. */
        parent: string | null;
      }
    | { kind: 'todos'; items: { text: string; state: 'done' | 'current' | 'pending' }[] }
    | { kind: 'handoff'; handoff: string; title: string }
    | { kind: 'question'; question: Question; answer: string | null }
    | { kind: 'marker'; marker: Marker; note: string | null }
  );

/** Where the work changed hands, and when the system spoke. */
export type Marker =
  | 'added'
  | 'step-started'
  | 'approved'
  | 'changes-requested'
  | 'paused'
  | 'resumed'
  | 'interrupted'
  | 'server-restarted'
  | 'limit-reached'
  | 'limit-reset'
  | 'failed'
  | 'retried'
  | 'done';

export type EntryOf<Kind extends Entry['kind']> = Extract<Entry, { kind: Kind }>;

/** A message from the human that the agent has not read yet. */
export interface QueuedMessage {
  id: string;
  text: string;
  attachments: Attachment[];
}

export interface Session {
  entries: Entry[];
  queued: QueuedMessage[];
}

export interface HistoryEvent {
  what: 'added' | 'step-done' | 'approved' | 'changes-requested' | 'marked-done' | 'now';
  stage: string | null;
  step: string | null;
  by: 'you' | 'agent';
  note: string | null;
  /** The handoff judged at this event, or made by it. */
  handoff: string | null;
}

export interface History {
  /** Newest cycle first, and within a cycle the newest event first. */
  cycles: { cycle: number; current: boolean; events: HistoryEvent[] }[];
}

/** A link, looked at before work is started from it. */
export interface LinkPreview extends WorkLink {
  /** The branch the work would get. `null`: nothing says yet which repository it is for. */
  branch: string | null;
  /** The repository it is an issue or a request of. `null`: its address names none, as Jira's do. */
  repository: LinkRepository | null;
}

export interface LinkRepository {
  /** What it is called there: `quietloop/ledger`, `acme/platform/ledger`. */
  name: string;
  /** The ids of those on the board that it is. None: it is not there. Several: it was cloned twice. */
  known: string[];
}

export interface StartupCheck {
  id: 'agent' | 'git' | 'limit';
  ok: boolean;
  text: string;
}

/** What a repository brings that the human should know of before they trust it. */
export interface Brought {
  /** Commands Claude Code runs by itself, each at an event of the session. */
  hooks: { file: string; event: string; runs: string }[];
  /** Programs Claude Code starts, or addresses it calls, as each session begins. */
  mcpServers: { file: string; name: string; runs: string }[];
  /** What else the repository sets of Claude Code, by name. */
  otherSettings: { file: string; names: string[] }[];
  /** The folder the agents' worktrees go in, when that is outside the repository. */
  worktreesOutside: string | null;
  /** The files that could not be read, so that nothing is known of what they bring. */
  unreadable: { file: string; why: string }[];
}

/** A repository T-Flow has been opened in. */
export interface KnownRepository {
  /** By what a request names it, and the app's address: its folder's name, or that and a number. */
  id: string;
  /** `owner/name` from its GitHub remote, or its folder's name without one. */
  name: string;
  /** Where it is on this machine, or was when T-Flow last saw it. */
  directory: string;
  /**
   * - `ready`: the human trusts it, and agents run in it.
   * - `not-trusted`: nothing runs in it before they say so.
   * - `not-there`: it is not at its place now, so nothing can run in it.
   */
  standing: 'ready' | 'not-trusted' | 'not-there';
}

/** What became of putting a repository on the board. */
export interface OpenedRepository {
  repository: KnownRepository | null;
  /** What the human should be told: what is not read, and what work there still waits for. */
  told: string[];
}

/**
 * What the app's frame shows: the repository that was asked about, and what is true of the whole
 * board. With no repository named, and several on the board or none, `repository`, `directory` and
 * `trust` are null.
 */
export interface Project {
  /** `owner/name` from the repository's GitHub remote, or the folder's name without one. */
  repository: string;
  directory: string;
  flowsFile: string;
  version: string;
  agents: { limit: number; running: number; queued: number };
  /** What an agent may do without asking the human, as the settings in force say it. */
  permissions: 'auto' | 'accept-edits' | 'ask' | 'bypass';
  /** Whether the human trusts the repository, without which no agent runs in it. */
  trust: {
    isGiven: boolean;
    brings: Brought | null;
    /**
     * The repository of the board that this one may be a new copy of: its own copy is gone. Only the
     * human can say so. Left out: there is none.
     */
    knownAs?: { id: string; name: string; directory: string; unfinished: number };
  };
  /** How many pieces of work wait on the human. */
  needsYou: number;
  checks: StartupCheck[];
  usageToday: Usage;
  /** What is used of the Claude plan's limits. `null` without a plan, as with an API key. */
  planUsage: PlanUsage | null;
  /** How many heavy commands run and wait, over all agents. `null`: the settings name none. */
  heavy: { limit: number; running: number; waiting: number } | null;
  /** When this server started. */
  startedAt: string;
  /** Set when this server took over work that an earlier one left. */
  restored: { resumed: number; waitingOnYou: number; gatesOpen: number } | null;
}

/** The limits of a Claude plan that every agent counts against. `null`: Claude does not say. */
export interface PlanUsage {
  fiveHour: LimitUsage | null;
  week: LimitUsage | null;
}

export interface LimitUsage {
  /** How much is used, from 0 to 100. */
  percent: number;
  /** When it starts again from nothing. */
  resetsAt: string | null;
}

export interface Upload {
  id: string;
  name: string;
  size: number;
}

export interface AddWork {
  /** A link to the work. Either this or `description`. */
  link?: string;
  /** The work in the human's words. Its first line is the title. */
  description?: string;
  note?: string;
  /** A flow's id. Left out: the default flow. */
  flow?: string;
  /** The model its agent runs with, by id or alias. Left out: the flow's, or else the default. */
  model?: string;
  branch?: string;
  /** Ids of files uploaded for it. */
  attachments?: string[];
}

export interface ServerEvent {
  id: string;
  type: 'work' | 'removed' | 'session' | 'project' | 'flows' | 'repositories' | 'server-error';
  data: unknown;
}

// What went wrong in T-Flow itself

/** An error that T-Flow wrote to its terminal. */
export interface ServerError {
  id: string;
  at: string;
  /** What T-Flow could not do. */
  message: string;
  /** What the error itself said. `null`: there is nothing but the message. */
  cause: string | null;
  /** All that is known of the error: what it said, and where in T-Flow it came from. */
  details: string | null;
  /** The id of the work that it is about. `null`: it is about none. */
  work: string | null;
}

/** The errors of this T-Flow since it was started. */
export interface ServerErrors {
  /** The newest first. */
  errors: ServerError[];
  /** How many older ones it had to let go. */
  dropped: number;
}
