import { describe, expect, test } from 'vitest';
import { startOfDay } from '../../../src/stores/time/spans';
import { Bands } from '../../../src/stores/works/bands';
import { minutesAgo, NOON, workAt } from '../../fakes/works';

const titles = (works: { title: string }[]) => works.map((work) => work.title);
const today = startOfDay(NOON);

describe('the bands of the board', () => {
  test('Needs you holds what waits on the human, the oldest wait first', () => {
    const gate = workAt({
      title: 'Gate',
      at: 'Approve the plan',
      state: 'waiting',
      needsYouFor: 5,
    });
    const failed = workAt({ title: 'Failed', at: 'Implement', state: 'failed', needsYouFor: 20 });
    const asking = workAt({ title: 'Asking', at: 'Implement', state: 'asking', needsYouFor: 1 });

    const bands = new Bands([gate, failed, asking], today);

    expect(titles(bands.needsYou)).toEqual(['Failed', 'Gate', 'Asking']);
  });

  test('In flight keeps the order the work was added in, whatever each agent is doing', () => {
    const working = workAt({ title: 'Working', at: 'Implement' });
    const queued = workAt({ title: 'Queued', at: 'Write the plan', state: 'queued' });
    const paused = workAt({ title: 'Paused', at: 'Write the plan', state: 'paused' });

    const bands = new Bands([working, queued, paused], today);

    expect(titles(bands.inFlight)).toEqual(['Working', 'Queued', 'Paused']);
    expect(bands.needsYou).toEqual([]);
  });

  test('work moves from one band to the other only when the turn changes hands', () => {
    const working = workAt({ title: 'Same work', at: 'Write the plan' });
    const handedOver = {
      ...working,
      state: 'waiting' as const,
      needsYou: true,
      needsYouSince: minutesAgo(0),
    };

    expect(titles(new Bands([working], today).inFlight)).toEqual(['Same work']);
    expect(titles(new Bands([handedOver], today).needsYou)).toEqual(['Same work']);
  });

  test('finished work is Done today when it ended today, and earlier otherwise', () => {
    const justDone = workAt({ title: 'Just done', state: 'done' });
    const yesterday = {
      ...workAt({ title: 'Yesterday', state: 'done' }),
      doneAt: minutesAgo(60 * 30),
    };

    const bands = new Bands([yesterday, justDone], today);

    expect(titles(bands.doneToday)).toEqual(['Just done']);
    expect(titles(bands.doneEarlier)).toEqual(['Yesterday']);
    expect(bands.inFlight).toEqual([]);
  });
});
