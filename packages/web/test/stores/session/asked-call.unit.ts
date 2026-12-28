import type { AskedCall } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { askedTexts, whyAsked } from '../../../src/stores/session/asked-call';

/** A call with nothing to tell but this. */
const call = (part: Partial<AskedCall>): AskedCall => ({
  removes: null,
  adds: null,
  rest: null,
  reason: null,
  blockedPath: null,
  ...part,
});

describe('the texts a permission shows under its call', () => {
  test('are what a write writes, with how much there is to read', () => {
    const adds = { text: 'on: push\njobs: {}\n', more: 0 };

    expect(askedTexts(call({ adds }))).toEqual([
      { label: 'Writes 2 lines, 18 characters', text: adds.text, note: null, tone: 'added' },
    ]);
  });

  test('are what an edit replaces, and what with', () => {
    const texts = askedTexts(
      call({ removes: { text: 'on: pull_request', more: 0 }, adds: { text: 'on: push', more: 0 } }),
    );

    expect(texts.map(({ label, text, tone }) => [label, text, tone])).toEqual([
      ['Replaces 1 line, 16 characters', 'on: pull_request', 'removed'],
      ['With 1 line, 8 characters', 'on: push', 'added'],
    ]);
  });

  test('say so when nothing is put in: the file or the text is emptied', () => {
    const nothing = { text: '', more: 0 };

    expect(askedTexts(call({ adds: nothing }))[0]).toMatchObject({ label: 'Writes nothing' });
    expect(
      askedTexts(call({ removes: { text: 'a', more: 0 }, adds: nothing })).at(-1),
    ).toMatchObject({ label: 'With nothing' });
  });

  test('say how much of a long text is not shown', () => {
    const [long] = askedTexts(call({ adds: { text: 'a'.repeat(20_000), more: 12_345 } }));

    expect(long?.label).toBe('Writes more than 1 line, 32,345 characters');
    expect(long?.note).toBe('These are the first 20,000 characters. 12,345 more are not shown.');
  });

  test('end with whatever else the call is made with', () => {
    const rest = '{\n  "replace_all": true\n}';

    expect(askedTexts(call({ rest }))).toEqual([
      { label: 'Called with', text: rest, note: null, tone: 'plain' },
    ]);
  });

  test('are none for a call that its own line tells whole', () => {
    expect(askedTexts(call({}))).toEqual([]);
  });
});

describe('why Claude Code asks', () => {
  test('is its reason, and the path it is about', () => {
    const asked = call({ reason: 'It is outside the worktree.', blockedPath: '/etc/hosts' });

    expect(whyAsked(asked)).toEqual([
      { label: 'Claude Code asks because', text: 'It is outside the worktree.' },
      { label: 'It is about the path', text: '/etc/hosts' },
    ]);
  });

  test('is left out when it gives none', () => {
    expect(whyAsked(call({}))).toEqual([]);
  });
});
