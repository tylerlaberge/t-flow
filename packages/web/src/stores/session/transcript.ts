import type { Entry, EntryOf } from '@t-flow/contract';

type ToolEntry = EntryOf<'tool'>;

/** A tool call, with the calls a subagent it started made inside it. */
export interface ToolCall {
  entry: ToolEntry;
  inside: ToolCall[];
}

/** One thing the transcript draws, top to bottom. */
export type TranscriptItem =
  /** Any line that is not a tool call: prose, a marker, a question, a handoff. */
  | { kind: 'line'; id: string; entry: Exclude<Entry, ToolEntry> }
  /** A run of tool calls, one after the other. A long run that is over folds into one line. */
  | { kind: 'calls'; id: string; calls: ToolCall[]; folds: boolean; summary: string };

/** From how many calls on a finished run folds into one line. */
const FOLDS_FROM = 6;

/** `6 tool calls: 5 Read, 1 Bash` */
function summaryOf(calls: ToolCall[]): string {
  const byTool = new Map<string, number>();
  for (const { entry } of calls) byTool.set(entry.tool, (byTool.get(entry.tool) ?? 0) + 1);
  const tools = [...byTool].map(([tool, count]) => `${count} ${tool}`).join(', ');
  return `${calls.length} tool calls: ${tools}`;
}

const isRunning = (call: ToolCall) => call.entry.state === 'running';

/**
 * Folds a session's entries into what its transcript draws. Calls made inside a subagent's
 * call move into it. Consecutive calls become a run. What the agent was told at a step sits
 * under that step's marker, whichever of the two was written first.
 */
export class Transcript {
  readonly items: TranscriptItem[];

  constructor(entries: Entry[]) {
    this.items = this.fold(
      this.markersFirst([...entries].sort((one, other) => one.seq - other.seq)),
    );
  }

  /** An instruction written just before its step's marker changes places with it. */
  private markersFirst(entries: Entry[]): Entry[] {
    const ordered = [...entries];
    for (let index = 0; index < ordered.length - 1; index += 1) {
      const told = ordered[index];
      const next = ordered[index + 1];
      if (told?.kind !== 'instruction' || next?.kind !== 'marker') continue;
      const sameStep = next.step === told.step && next.stage === told.stage;
      if (next.marker === 'step-started' && sameStep) {
        ordered[index] = next;
        ordered[index + 1] = told;
      }
    }
    return ordered;
  }

  private fold(entries: Entry[]): TranscriptItem[] {
    const calls = this.nested(entries);
    const items: TranscriptItem[] = [];
    for (const entry of entries) {
      if (entry.kind !== 'tool') {
        items.push({ kind: 'line', id: entry.id, entry });
        continue;
      }
      const call = calls.get(entry.id);
      if (!call || entry.parent !== null) continue;
      const last = items.at(-1);
      if (last?.kind === 'calls') last.calls.push(call);
      else items.push({ kind: 'calls', id: entry.id, calls: [call], folds: false, summary: '' });
    }
    return items.map((item, index) => this.settled(item, index === items.length - 1));
  }

  /** Every tool call by its entry's id, each holding the calls made inside it. */
  private nested(entries: Entry[]): Map<string, ToolCall> {
    const calls = new Map<string, ToolCall>();
    for (const entry of entries) {
      if (entry.kind === 'tool') calls.set(entry.id, { entry, inside: [] });
    }
    for (const call of calls.values()) {
      const parent = call.entry.parent === null ? undefined : calls.get(call.entry.parent);
      parent?.inside.push(call);
    }
    return calls;
  }

  /** Decides whether a run folds: it is long, nothing in it still runs, and more came after it. */
  private settled(item: TranscriptItem, isLast: boolean): TranscriptItem {
    if (item.kind !== 'calls') return item;
    const folds = item.calls.length >= FOLDS_FROM && !isLast && !item.calls.some(isRunning);
    return { ...item, folds, summary: summaryOf(item.calls) };
  }
}
