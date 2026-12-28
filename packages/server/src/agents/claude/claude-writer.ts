import type { Options } from '@anthropic-ai/claude-agent-sdk';
import { Refusal } from '../../errors/refusal.js';
import type { WritingRequest } from '../agent-runtime.js';
import type { AgentMachine } from './claude-agent.js';
import { ClaudeConversation } from './claude-conversation.js';
import { FailureWords } from './failure-words.js';
import { MessageReader } from './message-reader.js';
import { ToolLines } from './tool-lines.js';

/** How long Claude gets to write one text. */
const WRITTEN_WITHIN_MS = 180_000;

const NOBODY_WAITS = 'Nobody waits for the answer any more.';

/**
 * Has Claude write one text: a Claude Code process with one message in and its answer out. It is no
 * agent. It has no tools, no servers and no hooks, and takes nothing from the repository, so that
 * all it does is write. The human's own settings hold, since how they sign in may be among them.
 */
export class ClaudeWriter {
  private readonly failures = new FailureWords();

  constructor(
    private readonly machine: AgentMachine,
    /** The folder Claude Code is started in. */
    private readonly directory: string,
  ) {}

  async write({ text, model }: WritingRequest, until: AbortSignal): Promise<string> {
    const claude = new ClaudeConversation(this.options(model));
    let ended: string | null = null;
    const end = (why: string) => {
      ended ??= why;
      claude.end();
    };
    const leave = () => end(NOBODY_WAITS);
    const tooLate = setTimeout(() => end('Claude did not answer in time.'), WRITTEN_WITHIN_MS);
    until.addEventListener('abort', leave, { once: true });
    try {
      if (until.aborted) leave();
      claude.tell(this.machine.ids.uuid(), text, 'composed');
      return await this.answerOf(claude);
    } catch (error) {
      if (ended !== null) throw this.refusal(ended);
      if (error instanceof Refusal) throw error;
      const why = error instanceof Error ? error.message : String(error);
      throw this.refusal(`Claude Code ended: ${[why, claude.printed.trim()].join('\n').trim()}`);
    } finally {
      clearTimeout(tooLate);
      until.removeEventListener('abort', leave);
      claude.end();
    }
  }

  /** What Claude says until its turn ends. */
  private async answerOf(claude: ClaudeConversation): Promise<string> {
    const reader = new MessageReader(
      new ToolLines(this.directory),
      this.failures,
      this.machine.clock,
    );
    const said: string[] = [];
    for await (const message of claude.messages) {
      for (const report of reader.read(message).reports) {
        if (report.kind === 'said') said.push(report.text);
        if (report.kind !== 'turn-ended') continue;
        if (report.failure !== null) throw this.refusal(report.failure);
        return said.join('\n');
      }
    }
    throw new Error('it ended before it had answered');
  }

  private options(model: string | null): Options {
    return {
      cwd: this.directory,
      ...(model === null ? {} : { model }),
      systemPrompt: 'You write one text for a program, and answer with that text alone.',
      settingSources: ['user'],
      settings: { disableAllHooks: true },
      strictMcpConfig: true,
      tools: [],
      persistSession: false,
    };
  }

  private refusal(why: string): Refusal {
    return new Refusal('claude_unavailable', why);
  }
}
