import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { ApiClient } from '../api/api-client.js';
import type {
  AskedCall,
  Attachment,
  ContextUsage,
  EntryOf,
  Link,
  PlanUsage,
  Usage,
  Work,
} from '../api/types.js';

export interface ToolCall {
  /** The tool's name, as Claude Code names it: Bash, Read, Edit, Agent. */
  tool: string;
  /** What it is called with, in a line: a command, a path, a pattern. */
  title: string;
  /** The running subagent call this call is made inside. */
  inside?: RunningTool;
}

export interface ToolOutcome {
  /** A few words: `exit 0 · 47 passed`. */
  result?: string;
  output?: string;
  /** A unified diff, for a tool that changed a file. */
  diff?: string;
  failed?: boolean;
}

export interface HandoffInput {
  title: string;
  brief?: string;
  /** Markdown. */
  summary?: string;
  links?: Link[];
  /** Files in the agent's worktree to attach, by path. */
  attachments?: string[];
}

export interface Todo {
  text: string;
  state: 'done' | 'current' | 'pending';
}

/** A limit of the Claude plan that lets no agent go on before it resets. */
export interface ReachedLimit {
  which: '5-hour' | 'weekly';
  resetsAt: string;
}

/** A tool call the agent has started and not finished. */
export class RunningTool {
  constructor(
    private readonly agent: PuppetAgent,
    readonly entry: string,
  ) {}

  finishes(outcome: ToolOutcome = {}): Promise<void> {
    return this.agent.act({ act: 'finish-tool', entry: this.entry, ...outcome });
  }

  /** Can get no result any more, and Claude Code says so: whatever made the call is gone. */
  isCutOff(): Promise<void> {
    return this.agent.act({ act: 'cut-off-tool', entry: this.entry });
  }
}

/**
 * The agent of one piece of work, with the test holding its strings. In the tests T-Flow runs
 * its puppet runtime in place of Claude: an agent does nothing until a test says what it does,
 * and everything T-Flow tells the agent can be read back.
 *
 * Each method returns once T-Flow has taken the act in, so the next line of a test sees its
 * effect.
 */
export class PuppetAgent {
  constructor(
    private readonly api: ApiClient,
    private readonly workId: string,
  ) {}

  /** Writes a line of prose into its session. */
  says(text: string): Promise<void> {
    return this.act({ act: 'say', text });
  }

  /** Says a numbered line `count` times, to make a long transcript: "Line 1 of 80." */
  async saysLines(count: number): Promise<void> {
    for (let line = 1; line <= count; line += 1) await this.says(`Line ${line} of ${count}.`);
  }

  thinks(seconds: number, text?: string): Promise<void> {
    return this.act({ act: 'think', seconds, text });
  }

  /** Starts a tool call and leaves it running. */
  async starts(call: ToolCall): Promise<RunningTool> {
    const { entry } = await this.act<{ entry: string }>({
      act: 'start-tool',
      tool: call.tool,
      title: call.title,
      parent: call.inside?.entry,
    });
    return new RunningTool(this, entry);
  }

  /** Makes a tool call from start to finish. */
  async runs(call: ToolCall, outcome: ToolOutcome = {}): Promise<void> {
    const running = await this.starts(call);
    await running.finishes(outcome);
  }

  /** Makes several tool calls, one after the other. */
  async runsEach(calls: ToolCall[]): Promise<void> {
    for (const call of calls) await this.runs(call);
  }

  /** Replaces its todo list. */
  plans(items: Todo[]): Promise<void> {
    return this.act({ act: 'todos', items });
  }

  /** Gives the work its title, as an agent does once it has read what the work is. */
  names(title: string): Promise<void> {
    return this.act({ act: 'name-work', title });
  }

  /** Finishes its step by handing its work over, which ends its turn. */
  handsOver(handoff: HandoffInput): Promise<void> {
    return this.act({ act: 'hand-over', ...handoff });
  }

  /** Attaches a file of its worktree to the work: a recording, a screenshot, a log. */
  async attaches(pathInWorktree: string, caption?: string): Promise<Attachment> {
    const { attachment } = await this.act<{ attachment: Attachment }>({
      act: 'attach',
      path: pathInWorktree,
      caption,
    });
    return attachment;
  }

  /** Asks the human a question, with answers to pick from, and waits. */
  asks(question: string, options: string[] = [], detail?: string): Promise<void> {
    return this.act({ act: 'ask', question, options, detail });
  }

  /** Asks to be allowed a tool call, and waits. `whole`: what its one line does not tell of it. */
  asksPermission(
    { tool, title }: ToolCall,
    options = ['Allow once', 'Deny'],
    whole?: AskedCall,
  ): Promise<void> {
    return this.act({ act: 'ask-permission', tool, title, options, call: whole });
  }

  /** Ends its turn without handing over, as an agent does when it has said all it has to say. */
  stops(): Promise<void> {
    return this.act({ act: 'stop' });
  }

  /** Ends its turn while a subagent of its own goes on in the background, which is no stop. */
  waits(): Promise<void> {
    return this.act({ act: 'wait' });
  }

  /** Works again by itself after it stopped, as when a command it left running has ended. */
  goesOn(): Promise<void> {
    return this.act({ act: 'go-on' });
  }

  /** Stops with an error it cannot recover from. */
  fails(message: string): Promise<void> {
    return this.act({ act: 'fail', message });
  }

  /** Finds that Claude Code does not have its session any more, and so begins a new one. */
  startsOver(): Promise<void> {
    return this.act({ act: 'start-over' });
  }

  /**
   * Is refused by Claude because a limit of the plan is reached, which ends its turn. Claude says
   * which limit and when it resets, or neither.
   */
  reachesLimit(limit: ReachedLimit | null): Promise<void> {
    return this.act({ act: 'reach-limit', limit });
  }

  /** Reports what its work has cost so far. */
  reports(usage: Usage): Promise<void> {
    return this.act({ act: 'usage', ...usage });
  }

  /** Says how full its context is now. */
  fillsContext(context: ContextUsage): Promise<void> {
    return this.act({ act: 'context', ...context });
  }

  /** Says it runs with this model from now on, as Claude Code does when it changes to another by itself. */
  runsWith(model: string): Promise<void> {
    return this.act({ act: 'run-with', model });
  }

  /** Puts a file in its worktree, as its tools would. */
  async writes(pathInWorktree: string, content: string | Uint8Array): Promise<void> {
    const work = await this.api.work(this.workId);
    if (!work.worktree) throw new Error(`"${work.title}" has no worktree.`);
    const file = join(work.worktree, pathInWorktree);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  }

  /**
   * Runs a real command in a shell, in its worktree and with everything T-Flow gives an agent's
   * shell. Returns once the command has started, not once it has ended.
   */
  shell(command: string): Promise<void> {
    return this.act({ act: 'shell', command });
  }

  /** Everything T-Flow has told this agent, oldest first: each step's instructions, and what followed. */
  async told(): Promise<string[]> {
    const { entries } = await this.api.session(this.workId);
    return entries
      .filter((entry): entry is EntryOf<'instruction'> => entry.kind === 'instruction')
      .map((entry) => entry.text);
  }

  async lastTold(): Promise<string> {
    const told = await this.told();
    const last = told.at(-1);
    if (last === undefined) throw new Error('T-Flow has told this agent nothing.');
    return last;
  }

  /** Every message of the human's that has reached the agent, oldest first. */
  async heard(): Promise<string[]> {
    const { entries } = await this.api.session(this.workId);
    return entries
      .filter((entry): entry is EntryOf<'message'> => entry.kind === 'message')
      .map((entry) => entry.text);
  }

  act<Answer = void>(act: Record<string, unknown>): Promise<Answer> {
    return this.api.post(`/puppet/agents/${this.workId}/acts`, act);
  }
}

/** The puppet agents of a server, one per piece of work. */
export class PuppetAgents {
  constructor(private readonly api: ApiClient) {}

  of(work: Pick<Work, 'id'>): PuppetAgent {
    return new PuppetAgent(this.api, work.id);
  }

  /** Has Claude say how much of the plan's limits is used now. `null`: there is no plan. */
  planUses(usage: PlanUsage | null): Promise<void> {
    return this.api.post('/puppet/plan', { usage });
  }
}
