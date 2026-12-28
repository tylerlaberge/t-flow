import { describe, expect, test } from 'vitest';
import { ModelList } from '../../../src/agents/claude/model-list.js';
import { offeredModels } from './recorded-messages.js';

// Claude Code lists what it offers the account that is signed in. The list opens with an entry
// for its own default, and names the newest of each kind by a short name. T-Flow offers each
// model once, by the id that will always mean it.

const list = new ModelList(offeredModels());

describe('the models Claude Code offers', () => {
  test('are each listed once, by exact id: the entry for the default is not a model of its own', () => {
    expect(list.models.map((model) => [model.id, model.name])).toEqual([
      ['claude-opus-5-6', 'Opus 5.6'],
      ['claude-sonnet-5-6', 'Sonnet 5.6'],
      ['claude-haiku-5-5', 'Haiku 5.5'],
      ['claude-opus-5-5', 'Opus 5.5'],
    ]);
  });

  test('keep the short name of the newest of each kind, and an older one has none', () => {
    expect(list.models.map((model) => model.alias)).toEqual(['opus', 'sonnet', 'haiku', null]);
  });
});

describe('the default', () => {
  test('is the account’s, when Claude Code’s settings name no model', () => {
    expect(list.defaultFor(null)).toBe('claude-opus-5-6');
  });

  test('is the one Claude Code’s settings name, by its exact id', () => {
    expect(list.defaultFor('haiku')).toBe('claude-haiku-5-5');
  });

  test('is as it is written, when the settings name one that is not listed', () => {
    expect(list.defaultFor('claude-next-9')).toBe('claude-next-9');
  });

  test('is not known when Claude Code offered nothing and its settings name none', () => {
    expect(new ModelList([]).defaultFor(null)).toBeNull();
  });
});
