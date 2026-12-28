import { describe, expect, test } from 'vitest';
import { HeavyTurns } from '../../src/heavy/heavy-turns.js';

/** Turns for one heavy command at a time, with a list of whose turn has come. */
function oneAtATime() {
  const turns = new HeavyTurns({ limit: 1, commands: ['npm test'] });
  const begun: string[] = [];
  const ask = (work: string) => turns.ask(work, 'npm test', () => begun.push(work));
  return { turns, begun, ask };
}

describe('the turns of heavy commands', () => {
  test('are free again once, however often a command says that it left', () => {
    const { turns, begun, ask } = oneAtATime();
    const first = ask('work-1');
    ask('work-2');
    ask('work-3');

    first.leave();
    first.leave();

    expect(begun).toEqual(['work-1', 'work-2']);
    expect(turns.count).toEqual({ limit: 1, running: 1, waiting: 1 });
  });

  test('are handed out no more once the server stops, though a place comes free', () => {
    const { turns, begun, ask } = oneAtATime();
    const first = ask('work-1');
    const second = ask('work-2');

    turns.close();
    first.leave();

    expect(begun).toEqual(['work-1']);
    expect(second.isWaiting).toBe(true);
  });

  test('are told of with every piece of work that has a heavy command, as each moves', () => {
    const { turns, ask } = oneAtATime();
    const told: string[][] = [];
    turns.follow((works) => told.push(works));

    const first = ask('work-1');
    ask('work-2');
    first.leave();

    expect(told).toEqual([['work-1'], ['work-1', 'work-2'], ['work-1', 'work-2']]);
  });
});
