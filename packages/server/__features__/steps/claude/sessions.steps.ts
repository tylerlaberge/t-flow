import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SessionReference } from '../../../src/agents/claude/session-reference.js';
import { RecordingListener } from '../../fakes/recording-listener.js';
import { Claude, OLD_SESSION } from './claude.js';
import { hasNoSession, says } from './messages.js';

// The sessions that Claude Code is started on, a session that it does not have, and a process that ends.

/** T-Flow, taking its time over the model that an agent runs with. */
class SlowListener extends RecordingListener {
  isAsked = false;
  takesItIn: () => void = () => {};

  override async runsWith(model: string): Promise<void> {
    this.isAsked = true;
    await new Promise<void>((resolve) => {
      this.takesItIn = resolve;
    });
    await super.runsWith(model);
  }
}

class SlowTFlow {
  readonly heard = new SlowListener();
}

Given(
  'a Claude agent that T-Flow picks up from the session it had, while T-Flow is slow to take in what it reports',
  (world: TFlowWorld) => world.its(Claude).pickUpAnOldOne(world.its(SlowTFlow).heard),
);

const KILLED = 'Claude Code process exited with code 137';

/** Claude Code tells of a session that it does not have in one of two ways, and ends in both. */
When(
  'Claude Code says/said {} that it has no such session',
  async (world: TFlowWorld, how: string) => {
    const claude = world.its(Claude);
    const { process } = claude;
    const said = `No conversation found with session ID: ${process.session.id}`;
    await claude.does(() => {
      if (how === 'in the result of a turn') process.tells(hasNoSession(said));
      else if (how === 'in the last words of a process') process.options.stderr?.(`${said}\n`);
      else throw new Error(`Claude Code does not say it "${how}".`);
      process.dies('Claude Code process exited with code 1');
    });
  },
);

const failures = ({ heard }: Claude) => heard.heard.filter((said) => said.startsWith('failed: '));

/** T-Flow is told each time, with why the process ended. */
Given('its Claude Code process ended before it answered', async (world: TFlowWorld) => {
  const claude = world.its(Claude);
  const before = failures(claude).length;
  await claude.does(() => claude.process.dies(KILLED));
  expect(failures(claude)).toHaveLength(before + 1);
  expect(failures(claude).at(-1)).toContain(KILLED);
});

Given('its Claude Code process answered, and then ended', async (world: TFlowWorld) => {
  const claude = world.its(Claude);
  await claude.does(() => {
    claude.process.tells(says('I am on it.', { read: 10, written: 1 }));
    claude.process.dies(KILLED);
  });
  expect(claude.heard.heard).toContain('said: I am on it.');
  expect(failures(claude)).toHaveLength(1);
});

When(
  'T-Flow ends the Claude agent, and then takes in what it had reported',
  async (world: TFlowWorld) => {
    const claude = world.its(Claude);
    const { heard } = world.its(SlowTFlow);
    expect(heard.isAsked).toBe(true);
    await claude.does(async () => {
      const ended = claude.agent.stop();
      heard.takesItIn();
      await ended;
    });
  },
);

/** "A new one" has a name that no session before it had. */
Then(
  'Claude Code was started on these sessions, one after the other:',
  (world: TFlowWorld, table: DataTable) => {
    const known = new Map([[OLD_SESSION, 'the one that the agent had']]);
    const sessions = world.its(Claude).code.processes.map(({ session: { id, isNew } }) => {
      const name = known.get(id);
      if (name === undefined) {
        known.set(id, 'that one once more');
        return isNew ? 'a new one' : `${id}, which Claude Code never had`;
      }
      return isNew ? `a new one by the name of ${name}` : name;
    });
    expect(sessions).toEqual(table.raw().flat());
  },
);

Then(
  'T-Flow is told that the agent began anew with {string}, and nothing else',
  (world: TFlowWorld, introduction: string) => {
    expect(world.its(Claude).heard.heard).toEqual([`started over: ${introduction}`]);
  },
);

Then(
  'T-Flow is told that the Claude agent failed, with {string} in it',
  (world: TFlowWorld, words: string) => {
    const said = failures(world.its(Claude)).filter((failure) => failure.includes(words));
    expect(said).toHaveLength(1);
  },
);

Then(
  'T-Flow is told of the agent that it runs with {string}, and nothing else',
  (world: TFlowWorld, model: string) => {
    expect(world.its(SlowTFlow).heard.heard).toEqual([`runs with: ${model}`]);
  },
);

const stored = (world: TFlowWorld) => SessionReference.read(world.its(Claude).agent.reference);

Then(
  'what T-Flow stores of the agent is the new session, with nothing that the old one had cost',
  (world: TFlowWorld) => {
    const { id, isNew } = world.its(Claude).process.session;
    expect(isNew).toBe(true);
    expect(stored(world)).toEqual(new SessionReference(id, []));
  },
);

Then('what T-Flow stores of the agent is still the session that it had', (world: TFlowWorld) => {
  expect(stored(world)?.session).toBe(OLD_SESSION);
});
