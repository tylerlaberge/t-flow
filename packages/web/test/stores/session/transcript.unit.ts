import type { Entry } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { Transcript, type TranscriptItem } from '../../../src/stores/session/transcript';

let written = 0;

/** Writes an entry of a session, after the ones written before it. */
function entry(part: Record<string, unknown>): Entry {
  written += 1;
  const base = {
    id: `e${written}`,
    seq: written,
    at: '',
    cycle: 1,
    stage: 'Plan',
    step: 'Write the plan',
  };
  // A fake of the server's own words: the tests give each kind its fields.
  return { ...base, ...part } as Entry;
}

const said = (text: string) => entry({ kind: 'text', text });
const call = (title: string, more: Record<string, unknown> = {}) =>
  entry({
    kind: 'tool',
    tool: 'Read',
    title,
    state: 'done',
    result: null,
    output: null,
    diff: null,
    parent: null,
    ...more,
  });

/** What a transcript draws, in a word per item: `line:text`, `calls:3`, `folded:6`. */
const drawn = (items: TranscriptItem[]) =>
  items.map((item) =>
    item.kind === 'line'
      ? `line:${item.entry.kind}`
      : `${item.folds ? 'folded' : 'calls'}:${item.calls.length}`,
  );

describe('a session’s transcript', () => {
  test('keeps prose and tool calls in the order they were written, calls in a run', () => {
    const transcript = new Transcript([said('First.'), call('a.ts'), call('b.ts'), said('Then.')]);

    expect(drawn(transcript.items)).toEqual(['line:text', 'calls:2', 'line:text']);
  });

  test('folds a long run of calls into one line, once something follows it', () => {
    const run = ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => call(`${name}.ts`));
    const transcript = new Transcript([...run, said('There is no limiter today.')]);

    expect(drawn(transcript.items)).toEqual(['folded:6', 'line:text']);
    expect(transcript.items[0]).toMatchObject({ summary: '6 tool calls: 6 Read' });
  });

  test('leaves a long run open while it is the newest thing, or a call in it still runs', () => {
    const newest = ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => call(`${name}.ts`));
    const running = [
      ...newest.map((each) => ({ ...each })),
      call('g.ts', { state: 'running' }),
      said('Next.'),
    ];

    expect(drawn(new Transcript(newest).items)).toEqual(['calls:6']);
    expect(drawn(new Transcript(running).items)).toEqual(['calls:7', 'line:text']);
  });

  test('puts a subagent’s calls inside the call that started it', () => {
    const reviewer = call('code-reviewer · Review the diff', { tool: 'Agent' });
    const inside = call('src/export/csv-stream.ts', { parent: reviewer.id });
    const transcript = new Transcript([reviewer, inside]);

    const [item] = transcript.items;

    expect(drawn(transcript.items)).toEqual(['calls:1']);
    expect(item?.kind === 'calls' && item.calls[0]?.inside.map((each) => each.entry.id)).toEqual([
      inside.id,
    ]);
  });

  test('shows a call once, as it last was, when its entry is rewritten', () => {
    const started = call('pnpm vitest run', { state: 'running' });
    const finished = { ...started, state: 'done', result: 'exit 0' } as Entry;
    const byId = new Map([started, finished].map((each) => [each.id, each]));

    const transcript = new Transcript([...byId.values()]);

    expect(transcript.items).toMatchObject([
      { kind: 'calls', calls: [{ entry: { result: 'exit 0' } }] },
    ]);
  });

  test('puts what the agent was told under the marker of its step, whichever was written first', () => {
    const told = entry({ kind: 'instruction', text: 'Read the issue.' });
    const began = entry({ kind: 'marker', marker: 'step-started', note: null });

    const transcript = new Transcript([told, began]);

    expect(drawn(transcript.items)).toEqual(['line:marker', 'line:instruction']);
  });
});
