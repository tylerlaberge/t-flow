import type { Entry, ServerEvent, Session } from '@t-flow/contract';
import { SessionStore } from '../../../src/stores/session/session-store';

type ToolEntry = Extract<Entry, { kind: 'tool' }>;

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
    const [tool = '', ...title] = written.split(' ');
    this.saved.entries.push({
      id: 'line-1',
      seq: 1,
      at: '2026-05-04T12:00:00.000Z',
      cycle: 1,
      stage: 'Develop',
      step: 'Implement',
      kind: 'tool',
      tool,
      title: title.join(' '),
      state: 'running',
      result: null,
      output: null,
      diff: null,
      parent: null,
    });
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

  /** The one tool call, as the app has it. */
  private get call(): ToolEntry {
    const call = this.session.lines.find((line) => line.kind === 'tool');
    if (!call) throw new Error('The open session has no tool call.');
    return call;
  }
}
