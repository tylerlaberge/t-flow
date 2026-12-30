import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Claude } from './claude.js';
import { calls, callsInside, comesBack, runsBehind } from './messages.js';

// A subagent of a Claude agent, as Claude Code tells of it. What the subagent does names the call that started
// it. "This subagent" is the one that was started last.

const STARTS_IT = 'call-of-the-subagent';

const inputOf = (subagent: string) => {
  const [type, description] = subagent.split(' · ');
  if (!type || !description)
    throw new Error(`"${subagent}" does not say what the subagent is to do.`);
  return { subagent_type: type, description, prompt: `${description}.` };
};

/** Claude Code ends the call at once, and tells what runs in the background now. */
Given(
  'Claude Code told that the agent started the subagent {string}, which goes on in the background',
  (world: TFlowWorld, subagent: string) =>
    world
      .its(Claude)
      .tellsOf(
        calls(STARTS_IT, 'Agent', { ...inputOf(subagent), run_in_background: true }),
        comesBack(STARTS_IT, 'Async agent launched successfully.', { status: 'async_launched' }),
        runsBehind([{ command: subagent }]),
      ),
);

Given(
  'Claude Code told that the agent started the subagent {string}, and waits for it',
  (world: TFlowWorld, subagent: string) =>
    world.its(Claude).tellsOf(calls(STARTS_IT, 'Agent', inputOf(subagent))),
);

/** A command goes by its own words: no scenario runs one twice. */
Given('Claude Code told that this subagent runs {string}', (world: TFlowWorld, command: string) =>
  world.its(Claude).tellsOf(callsInside(STARTS_IT, command, 'Bash', { command })),
);

Given(
  'Claude Code told that the agent itself runs {string}',
  (world: TFlowWorld, command: string) =>
    world.its(Claude).tellsOf(calls(command, 'Bash', { command })),
);

When(
  'Claude Code tells/told that {string} ended, and printed {string}',
  (world: TFlowWorld, command: string, printed: string) =>
    world
      .its(Claude)
      .tellsOf(
        comesBack(command, printed, { stdout: printed, stderr: '', interrupted: false }, STARTS_IT),
      ),
);

/** One that its agent waited for: the call that started it has its result. */
Given(
  'Claude Code told that this subagent ended, and reported {string}',
  (world: TFlowWorld, report: string) =>
    world.its(Claude).tellsOf(comesBack(STARTS_IT, report, { status: 'completed' })),
);

When('Claude Code tells that nothing runs in the background any more', (world: TFlowWorld) =>
  world.its(Claude).tellsOf(runsBehind([])),
);

Then(
  'the last call to end has this for its output: {string}',
  (world: TFlowWorld, output: string) => {
    expect(world.its(Claude).heard.finished.at(-1)?.output).toBe(output);
  },
);
