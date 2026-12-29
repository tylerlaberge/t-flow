import type { Entry } from '@t-flow/contract';
import {
  type ToolCall,
  Transcript,
  type TranscriptItem,
} from '../../../src/stores/session/transcript';

type ToolEntry = Extract<Entry, { kind: 'tool' }>;

/** One thing that the app draws of a session. */
export interface DrawnRow {
  what: string;
  words: string;
}

/** What the app has of a session: its lines by their ids, so that one that is written anew takes its own place. */
export class DrawnSession {
  private readonly lines = new Map<string, Entry>();

  says(text: string): void {
    this.write({ ...this.nextLine(), kind: 'text', text });
  }

  isTold(text: string): void {
    this.write({ ...this.nextLine(), kind: 'instruction', text });
  }

  beginsItsStep(): void {
    this.write({ ...this.nextLine(), kind: 'marker', marker: 'step-started', note: null });
  }

  /** `Read a.ts`: the tool, and what it is called with. `inside`: the call of a subagent that makes it. */
  calls(written: string, state: ToolEntry['state'], inside?: string): void {
    const [tool = '', ...title] = written.split(' ');
    this.write({
      ...this.nextLine(),
      kind: 'tool',
      tool,
      title: title.join(' '),
      state,
      result: null,
      output: null,
      diff: null,
      parent: inside === undefined ? null : this.call(inside).id,
    });
  }

  /** Writes the line of that call anew, now that it has ended. */
  ends(written: string, result: string): void {
    this.write({ ...this.call(written), state: 'done', result });
  }

  /** What the app draws of it, from the top: a row for each thing. */
  draw(): DrawnRow[] {
    return new Transcript([...this.lines.values()]).items.map(rowOf);
  }

  private call(written: string): ToolEntry {
    const call = [...this.lines.values()]
      .filter((line) => line.kind === 'tool')
      .find(({ tool, title }) => `${tool} ${title}` === written);
    if (!call) throw new Error(`The session has no tool call "${written}".`);
    return call;
  }

  private write(line: Entry): void {
    this.lines.set(line.id, line);
  }

  private nextLine() {
    const seq = this.lines.size + 1;
    return {
      id: `line-${seq}`,
      seq,
      at: '2026-05-04T12:00:00.000Z',
      cycle: 1,
      stage: 'Plan',
      step: 'Write the plan',
    };
  }
}

function rowOf(item: TranscriptItem): DrawnRow {
  if (item.kind === 'line') return rowOfLine(item.entry);
  if (item.folds) return { what: 'one line for a run of tool calls', words: item.summary };
  return { what: 'tool calls, each on its line', words: item.calls.map(wordsOf).join(', ') };
}

/** The call, how it ended, and the calls that it opens to: `Agent reviewer (Read a.ts)`. */
function wordsOf({ entry, inside }: ToolCall): string {
  const result = entry.result === null ? '' : `: ${entry.result}`;
  const within = inside.length === 0 ? '' : ` (${inside.map(wordsOf).join(', ')})`;
  return `${entry.tool} ${entry.title}${result}${within}`;
}

function rowOfLine(entry: Entry): DrawnRow {
  switch (entry.kind) {
    case 'text':
      return { what: 'what the agent said', words: entry.text };
    case 'instruction':
      return { what: 'what the agent was told', words: entry.text };
    case 'marker':
      return { what: 'the mark of a step', words: `${entry.stage} · ${entry.step}` };
    default:
      throw new Error(`No scenario writes a line of the kind "${entry.kind}".`);
  }
}
