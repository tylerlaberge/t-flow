import { describe, expect, test } from 'vitest';
import { Turns } from '../../../src/agents/claude/turns.js';

describe('when a turn of the agent’s ends', () => {
  test('the agent rests, once it has read all it was told', () => {
    const turns = new Turns();
    turns.told('step');

    expect(turns.ended(['step'])).toBe('rests');
    expect(turns.isRunning).toBe(false);
  });

  test('the agent goes on, when it was told more that the turn did not read', () => {
    const turns = new Turns();
    turns.told('step');
    turns.told('next step');

    expect(turns.ended(['step'])).toBe('goes-on');
    expect(turns.isRunning).toBe(true);
    expect(turns.ended(['next step'])).toBe('rests');
  });

  test('it is no news when T-Flow itself cut the turn short, and the turn after is told again', () => {
    const turns = new Turns();
    turns.told('step');
    turns.cutShort();

    const cut = turns.ended(['step']);
    turns.told('carry on');

    expect(cut).toBe('was-cut-short');
    expect(turns.ended(['carry on'])).toBe('rests');
  });

  test('a turn cut short while more was told still goes on to it', () => {
    const turns = new Turns();
    turns.told('step');
    turns.cutShort();
    turns.told('carry on');

    expect(turns.ended(['step'])).toBe('goes-on');
    expect(turns.ended(['carry on'])).toBe('rests');
  });
});
