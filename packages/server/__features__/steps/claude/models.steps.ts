import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ModelList } from '../../../src/agents/claude/model-list.js';
import { offeredModels } from '../../fakes/recorded-messages.js';
import { Claude, OLD_SESSION } from './claude.js';
import { fallsBack } from './messages.js';

// The models that Claude Code offers, and the one that an agent runs with.

/** The models that the human can pick from, and the one that stands when they pick none. */
class Offered {
  list = new ModelList([]);
  byDefault: string | null | undefined;
}

/** They are what a real account was offered: the table has to say the same. */
Given('Claude Code offers the account these models:', (world: TFlowWorld, table: DataTable) => {
  const offered = offeredModels();
  expect(
    offered.map(({ value, resolvedModel, displayName }) => [value, resolvedModel, displayName]),
  ).toEqual(table.rows());
  world.its(Offered).list = new ModelList(offered);
});

Given('Claude Code offers no model', (world: TFlowWorld) => {
  world.its(Offered).list = new ModelList([]);
});

Then(
  'the human can pick from these models, in this order:',
  (world: TFlowWorld, table: DataTable) => {
    const { models } = world.its(Offered).list;
    expect(models.map(({ id, name, alias }) => [id, name, alias ?? ''])).toEqual(table.rows());
  },
);

When('the settings of Claude Code name the model {string}', (world: TFlowWorld, named: string) => {
  const offered = world.its(Offered);
  offered.byDefault = offered.list.defaultFor(named);
});

When('the settings of Claude Code name no model', (world: TFlowWorld) => {
  const offered = world.its(Offered);
  offered.byDefault = offered.list.defaultFor(null);
});

Then('the default is {string}', (world: TFlowWorld, model: string) => {
  expect(world.its(Offered).byDefault).toBe(model);
});

Then('the default is not known', (world: TFlowWorld) => {
  expect(world.its(Offered).byDefault).toBeNull();
});

// The model of an agent

Given(
  'a Claude agent whose work comes to the model {string}',
  (world: TFlowWorld, model: string) => {
    const claude = world.its(Claude);
    claude.assignment.model = model;
    return claude.startAgent();
  },
);

Given('a Claude agent whose work comes to no model', (world: TFlowWorld) => {
  const claude = world.its(Claude);
  expect(claude.assignment.model).toBeNull();
  return claude.startAgent();
});

Given(
  'a Claude agent that T-Flow picks up, whose work comes to the model {string}',
  (world: TFlowWorld, model: string) => {
    const claude = world.its(Claude);
    claude.assignment.model = model;
    return claude.pickUpAnOldOne();
  },
);

Then(
  'Claude Code is started with the model {string}, on a new session',
  (world: TFlowWorld, model: string) => {
    const { options, session } = world.its(Claude).process;
    expect(options.model).toBe(model);
    expect(session.isNew).toBe(true);
  },
);

Then(
  'Claude Code is started with the model {string}, on the session that the agent had',
  (world: TFlowWorld, model: string) => {
    const { options, session } = world.its(Claude).process;
    expect(options.model).toBe(model);
    expect(session).toEqual({ id: OLD_SESSION, isNew: false });
  },
);

Then('Claude Code is started with no model named', (world: TFlowWorld) => {
  expect(world.its(Claude).process.options).not.toHaveProperty('model');
});

When(
  'Claude Code goes over to the model {string} for the rest of the session',
  (world: TFlowWorld, model: string) => world.its(Claude).tellsOf(fallsBack(model, 'session')),
);

When(
  'Claude Code goes over to the model {string} for a subagent alone',
  (world: TFlowWorld, model: string) => world.its(Claude).tellsOf(fallsBack(model, 'local')),
);

Then(
  'T-Flow is told of these models, one after the other:',
  (world: TFlowWorld, table: DataTable) => {
    const { heard } = world.its(Claude).heard;
    const models = heard.filter((said) => said.startsWith('runs with: '));
    expect(models).toEqual(table.raw().map(([model]) => `runs with: ${model}`));
  },
);

// What else it is started with

Given(
  '{int} of the heavy commands {string} and {string} may run at once',
  (world: TFlowWorld, limit: number, ...commands: string[]) => {
    world.its(Claude).heavy = { limit, commands };
  },
);

Then(
  'Claude Code reads the settings of the developer, those of the project, and those that the project keeps out of git',
  (world: TFlowWorld) => {
    const { settingSources } = world.its(Claude).process.options;
    expect(settingSources).toEqual(['user', 'project', 'local']);
  },
);

Then('T-Flow gives it no plugin', (world: TFlowWorld) => {
  expect(world.its(Claude).process.options).not.toHaveProperty('plugins');
});

Then('it was told of the heavy commands {string}', (world: TFlowWorld, words: string) => {
  const { systemPrompt } = world.its(Claude).process.options;
  // Added to what Claude Code tells every agent.
  expect(systemPrompt).toMatchObject({
    type: 'preset',
    preset: 'claude_code',
    append: expect.stringContaining(words),
  });
});
