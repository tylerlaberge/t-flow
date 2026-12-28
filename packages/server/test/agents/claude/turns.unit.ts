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

  test('the agent waits, while something it started runs in the background', () => {
    const turns = new Turns();
    turns.told('step');
    turns.runsBehind(1);

    expect(turns.ended(['step'])).toBe('waits');
    expect(turns.isRunning).toBe(false);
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

describe('when a turn of the agent’s begins', () => {
  test('it was told something, as T-Flow knows', () => {
    const turns = new Turns();
    turns.told('step');

    expect(turns.began()).toBe('was-told');
  });

  test('it woke by itself, once what it waited for had ended', () => {
    const turns = new Turns();
    turns.told('step');
    turns.runsBehind(1);
    turns.ended(['step']);
    turns.runsBehind(0);

    expect(turns.began()).toBe('woke');
    expect(turns.isRunning).toBe(true);
    expect(turns.ended([])).toBe('rests');
  });

  test('it is held when T-Flow stopped it while it waited, and the end of that turn is no news', () => {
    const turns = new Turns();
    turns.told('step');
    turns.runsBehind(1);
    turns.ended(['step']);
    turns.cutShort();
    turns.runsBehind(0);

    expect(turns.began()).toBe('is-held');
    expect(turns.ended([])).toBe('was-cut-short');
  });

  test('it is held no longer once it was told something', () => {
    const turns = new Turns();
    turns.told('step');
    turns.cutShort();
    turns.ended(['step']);
    turns.told('carry on');
    turns.ended(['carry on']);

    expect(turns.began()).toBe('woke');
  });
});
