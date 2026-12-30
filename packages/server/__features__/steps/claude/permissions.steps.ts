import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AskedCalls, permissionsIn } from './asked-calls.js';
import { Claude } from './claude.js';

// What an agent may do. "It" is a Claude agent at work, and "the call" is what it wants to do. T-Flow decides on
// one that Claude Code asks it about, or puts it to the human.

const SOME_FILE = '/worktrees/tf-rate-limit/CHANGELOG.md';

Given('a Claude agent at work, under the setting {string}', (world: TFlowWorld, setting: string) =>
  world.its(AskedCalls).startsAnAgent(setting),
);

// How Claude Code is started

When(
  'Claude Code is started under the setting {string}',
  async (world: TFlowWorld, setting: string) => {
    const claude = world.its(Claude);
    claude.permissions = permissionsIn(setting);
    await claude.startAgent();
    await claude.does(() => claude.agent.instruct({ text: 'Go on.', holdsOutsideText: false }));
  },
);

Then('it runs in its mode {string}', (world: TFlowWorld, mode: string) => {
  const { options } = world.its(Claude).process;
  expect(options.permissionMode).toBe(mode);
  // Claude Code refuses to run with no checks unless it is told this as well.
  expect(options.allowDangerouslySkipPermissions).toBe(mode === 'bypassPermissions');
});

Then('it asks T-Flow about a call that it cannot check', (world: TFlowWorld) => {
  const { options } = world.its(Claude).process;
  expect(options.askWhenAutoModeCannotCheck).toBe(true);
  expect(options.canUseTool).toBeDefined();
});

// What the agent wants to do

When('it wants to edit the file {string}', (world: TFlowWorld, path: string) =>
  world
    .its(AskedCalls)
    .makes({ tool: 'Edit', input: { file_path: path, old_string: 'a', new_string: 'b' } }),
);

When('it wants to write the file {string}', (world: TFlowWorld, path: string) =>
  world.its(AskedCalls).makes({ tool: 'Write', input: { file_path: path, content: '' } }),
);

When(
  'it wants to run the command {string}, to {string}',
  (world: TFlowWorld, command: string, description: string) =>
    world.its(AskedCalls).makes({ tool: 'Bash', input: { command, description } }),
);

When("it calls T-Flow's own tool {string}", (world: TFlowWorld, name: string) =>
  world.its(AskedCalls).makes({ tool: `mcp__t-flow__${name}`, input: { title: 'Plan written' } }),
);

Given(
  'Claude Code asks about the next call since {string}, for the path {string}',
  (world: TFlowWorld, decisionReason: string, blockedPath: string) => {
    world.its(AskedCalls).why = { decisionReason, blockedPath };
  },
);

When(
  'it calls/called the tool {string} with:',
  (world: TFlowWorld, tool: string, input: DocString) =>
    world.its(AskedCalls).makes({ tool, input: JSON.parse(`${input}`) }),
);

When('it makes/made that call again', (world: TFlowWorld) => world.its(AskedCalls).makesItAgain());

When('it wants to write {int} characters into a file', (world: TFlowWorld, characters: number) =>
  world.its(AskedCalls).makes({
    tool: 'Write',
    input: { file_path: SOME_FILE, content: 'a'.repeat(characters) },
  }),
);

When(
  'it wants to put {string} in the place of {int} characters of a file',
  (world: TFlowWorld, text: string, characters: number) =>
    world.its(AskedCalls).makes({
      tool: 'Edit',
      input: { file_path: SOME_FILE, old_string: 'a'.repeat(characters), new_string: text },
    }),
);

When(
  'it calls the tool {string} with {int} characters in the field {string}, and then {string}',
  (world: TFlowWorld, tool: string, characters: number, field: string, end: string) =>
    world.its(AskedCalls).makes({ tool, input: { [field]: `${'a'.repeat(characters)}; ${end}` } }),
);

// What comes of it

/** It runs as it was made, with nothing in it changed. */
Then('the call runs, and the human is not asked', (world: TFlowWorld) => {
  const asked = world.its(AskedCalls);
  expect(asked.decision).toEqual({ behavior: 'allow', updatedInput: asked.last?.input });
  expect(asked.wasNeverAsked).toBe(true);
});

/** The call waits for their answer. */
Then('the human is asked to allow {string}', (world: TFlowWorld, call: string) => {
  expect(world.its(AskedCalls).question).toMatchObject({ kind: 'permission', question: call });
});

Then('they read that it is to {string}', (world: TFlowWorld, purpose: string) => {
  expect(world.its(AskedCalls).question.detail).toBe(purpose);
});

Then('they can answer {string} or {string}', (world: TFlowWorld, allow: string, deny: string) => {
  const { options } = world.its(AskedCalls).question;
  expect(options.map(({ label }) => label)).toEqual([allow, deny]);
});

/** Whatever is not in the table is not there. A text that is listed is there whole. */
Then(
  'the human reads this of the call, and nothing else:',
  (world: TFlowWorld, table: DataTable) => {
    const { kind, question, detail, call } = world.its(AskedCalls).question;
    expect(kind).toBe('permission');
    expect([call?.adds?.more ?? 0, call?.removes?.more ?? 0]).toEqual([0, 0]);
    const parts: [string, string | null | undefined][] = [
      ['the call', question],
      ['what it is for', detail],
      ['takes out', call?.removes?.text],
      ['puts in', call?.adds?.text],
      ['the rest', call?.rest],
      ['why Claude Code asks', call?.reason],
      ['the path that made it ask', call?.blockedPath],
    ];
    const shown = parts.filter(([, text]) => text !== null && text !== undefined);
    expect(shown).toEqual(table.raw());
  },
);

Then(
  'the human reads the first {int} characters of what it puts in, and that there are {int} more',
  (world: TFlowWorld, characters: number, more: number) => {
    const { call } = world.its(AskedCalls).question;
    expect(call?.adds).toEqual({ text: 'a'.repeat(characters), more });
  },
);

Then(
  'the human reads the first {int} characters of what it takes out, and that there are {int} more',
  (world: TFlowWorld, characters: number, more: number) => {
    const { call } = world.its(AskedCalls).question;
    expect(call?.removes).toEqual({ text: 'a'.repeat(characters), more });
  },
);

Then('the human reads all of what it puts in: {string}', (world: TFlowWorld, text: string) => {
  expect(world.its(AskedCalls).question.call?.adds).toEqual({ text, more: 0 });
});

Then(
  'the human reads all {int} characters, and {string} after them',
  (world: TFlowWorld, characters: number, end: string) => {
    const { question } = world.its(AskedCalls).question;
    expect(question).toContain(`${'a'.repeat(characters)}; ${end}`);
  },
);

// The answer

When('the human picks/picked {string}', (world: TFlowWorld, option: string) =>
  world.its(AskedCalls).answers({ option }),
);

When('the human answers in words of their own: {string}', (world: TFlowWorld, text: string) =>
  world.its(AskedCalls).answers({ text }),
);

When('its turn is cut short before the human answers', (world: TFlowWorld) =>
  world.its(AskedCalls).isCutShort(),
);

Given('T-Flow was restarted before the human answered', (world: TFlowWorld) =>
  world.its(AskedCalls).restarts(),
);

Then('the call runs, just as it was made', (world: TFlowWorld) => {
  const { decision, last } = world.its(AskedCalls);
  expect(decision).toEqual({ behavior: 'allow', updatedInput: last?.input });
});

Then('the call does not run, and the agent is told {string}', (world: TFlowWorld, why: string) => {
  expect(world.its(AskedCalls).decision).toEqual({ behavior: 'deny', message: why });
});

// A question of the agent's own, which it asks with a tool of Claude Code's

Given(
  'it asked the human {string}, with these options:',
  async (world: TFlowWorld, question: string, table: DataTable) => {
    const options = table
      .hashes()
      .map((row) => ({ label: row.option, description: row['what it says'] }));
    const asked = world.its(AskedCalls);
    const input = { questions: [{ question, header: 'Color', multiSelect: false, options }] };
    await asked.makes({ tool: 'AskUserQuestion', input });
    expect(asked.question).toMatchObject({ kind: 'question', question, options });
  },
);

/** With all that it had asked, unchanged. */
Then('its question comes back with the answer {string}', (world: TFlowWorld, answer: string) => {
  const { decision, last } = world.its(AskedCalls);
  const { question } = world.its(Claude).heard.questions.at(-1) ?? {};
  expect(decision).toEqual({
    behavior: 'allow',
    updatedInput: { ...last?.input, answers: { [`${question}`]: answer } },
  });
});
