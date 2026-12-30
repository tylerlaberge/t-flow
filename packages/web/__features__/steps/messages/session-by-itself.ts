import type { ServerEvent, Session } from '@t-flow/contract';
import { SessionStore } from '../../../src/stores/session/session-store';
import { type ToolEntry, toolLine } from './tool-line';

const WORK = 'work-1';

/** The session of one piece of work with no page: what the app loads of it, and what it hears after that. */
export class SessionByItself {
  private readonly saved: Session = { entries: [], queued: [] };
  private hear: (event: ServerEvent) => void = () => {};
  readonly session = new SessionStore(
    WORK,
    { session: async () => this.saved, takeBack: async () => {} },
    {
      whenLinked: (run) => {
        run();
        return () => {};
      },
      hear: (hearer) => {
        this.hear = hearer;
        return () => {};
      },
    },
    () => null,
  );

  /** `Bash pnpm vitest run`: the tool, and what it is called with. */
  runs(written: string): void {
    this.saved.entries.push(toolLine(1, written, 'running'));
  }

  queues(text: string): void {
    this.saved.queued.push({ id: 'message-1', text, attachments: [] });
  }

  async open(): Promise<void> {
    this.session.mount();
    await new Promise((resolve) => setImmediate(resolve));
  }

  /** T-Flow writes the line of that call anew. */
  callEnds(): void {
    const entry: ToolEntry = { ...this.call, state: 'done', result: 'exit 0' };
    this.hear({ id: '1', type: 'session', data: { work: WORK, entry } });
    if (this.call.state === 'running') throw new Error('The app did not see that the call ended.');
  }

  /** T-Flow writes the line of a subagent that goes on in the background, and that of a call it makes. */
  subagentCalls(written: string): void {
    this.hears(toolLine(2, 'Agent code-reviewer · Review the diff', 'done'));
    this.hears(toolLine(3, written, 'running', 2));
  }

  subagentsCallEnds(): void {
    this.hears({ ...this.lineAt(3), state: 'done', result: 'exit 0' });
  }

  private hears(entry: ToolEntry): void {
    this.hear({ id: `${entry.seq}`, type: 'session', data: { work: WORK, entry } });
    if (this.lineAt(entry.seq).state !== entry.state)
      throw new Error(`The app did not take in "${entry.tool} ${entry.title}".`);
  }

  /** The call of the agent's own, as the app has it. */
  private get call(): ToolEntry {
    return this.lineAt(1);
  }

  private lineAt(seq: number): ToolEntry {
    const line = this.session.lines.find((one) => one.seq === seq);
    if (line?.kind !== 'tool') throw new Error(`The open session has no tool call as line ${seq}.`);
    return line;
  }
}
