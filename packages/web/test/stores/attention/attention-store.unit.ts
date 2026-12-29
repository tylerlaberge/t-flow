import type { Work } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { AttentionStore } from '../../../src/stores/attention/attention-store';
import { noticeOf } from '../../../src/stores/attention/away-notices-store';
import { startOfDay } from '../../../src/stores/time/spans';
import { BandsStore } from '../../../src/stores/works/bands-store';
import { NOON, workAt } from '../../fakes/works';

/** An attention store over these works, with the app standing at one of them or at the board. */
function attentionOver(works: Work[], openWork: string | null = null) {
  const went: string[] = [];
  const bands = new BandsStore({ all: works }, { now: NOON, today: startOfDay(NOON) });
  const router = { workId: openWork, go: (address: string) => void went.push(address) };
  const notifier = { undecided: false, ask: async () => undefined };
  return { attention: new AttentionStore(bands, router, notifier), went };
}

describe('what waits on the human', () => {
  test('is gates, questions and failures, and nothing the agents have', () => {
    const { attention } = attentionOver([
      workAt({ at: 'Approve the plan', state: 'waiting' }),
      workAt({ at: 'Implement', state: 'asking' }),
      workAt({ at: 'Write the plan', state: 'failed' }),
      workAt({ at: 'Implement' }),
      workAt({ at: 'Write the plan', state: 'paused' }),
      workAt({ at: 'Write the plan', state: 'queued' }),
      workAt({ state: 'done' }),
    ]);

    expect(attention.count).toBe(3);
    expect(attention.pillWords).toBe('need you');
  });

  test('the pill says "needs" for one, and All clear for none', () => {
    const one = attentionOver([workAt({ at: 'Approve the plan', state: 'waiting' })]).attention;
    const none = attentionOver([workAt({ at: 'Implement' })]).attention;

    expect(one.pillWords).toBe('needs you');
    expect(none.isClear).toBe(true);
    expect(none.pillWords).toBe('All clear');
  });

  test('is listed oldest first, each saying what to do', () => {
    const { attention } = attentionOver([
      workAt({ at: 'Review the tests', state: 'waiting', needsYouFor: 5 }),
      workAt({ at: 'Implement', state: 'asking', needsYouFor: 1 }),
      workAt({ at: 'Write the plan', state: 'failed', needsYouFor: 30 }),
    ]);

    expect(attention.items.map((item) => item.todo)).toEqual([
      'Failed · Write the plan',
      'Review the tests',
      'Answer a question',
    ]);
  });
});

describe('the next thing waiting', () => {
  const oldest = workAt({
    title: 'Oldest',
    at: 'Approve the plan',
    state: 'waiting',
    needsYouFor: 9,
  });
  const newer = workAt({
    title: 'Newer',
    at: 'Approve the plan',
    state: 'waiting',
    needsYouFor: 3,
  });
  const working = workAt({ title: 'Working', at: 'Implement' });

  test('from the board is the one that has waited longest', () => {
    const { attention, went } = attentionOver([newer, working, oldest]);

    attention.openNext();

    expect(went).toEqual([`/work/${oldest.id}`]);
  });

  test('from a piece of work that waits is the one after it', () => {
    const { attention } = attentionOver([newer, oldest], oldest.id);

    expect(attention.nextAfter(oldest.id)?.title).toBe('Newer');
    expect(attention.nextAfter(newer.id)?.title).toBe('Oldest');
  });

  test('is nothing when nothing else waits', () => {
    const { attention, went } = attentionOver([oldest, working], oldest.id);

    attention.openNext();

    expect(attention.nextAfter(oldest.id)).toBeNull();
    expect(went).toEqual([]);
  });
});

describe('a notification for work that began to wait', () => {
  const ISSUE = 'https://github.com/quietloop/switchyard/issues/412';

  test('at a gate leads with the step to do, then the work and where it stands', () => {
    const work: Work = {
      ...workAt({ title: 'Rate-limit the events API', at: 'Approve the plan', state: 'waiting' }),
      source: { kind: 'link', url: ISSUE },
      links: [{ url: ISSUE, kind: 'ticket', site: 'github', name: '#412' }],
    };

    expect(noticeOf(work)).toEqual({
      title: 'Approve the plan',
      body: 'Rate-limit the events API · #412 · Plan, cycle 1',
    });
  });

  test('for a failure carries the error', () => {
    const work = workAt({ title: 'Bump Node', at: 'Implement', state: 'failed' });

    expect(noticeOf(work)).toEqual({
      title: 'Failed: Bump Node',
      body: 'API error 529: overloaded.',
    });
  });
});
