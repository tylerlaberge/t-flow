import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { Instruction, KeptQuestion } from '../../../src/agents/agent-runtime.js';
import { Refusal } from '../../../src/errors/refusal.js';
import type { FollowUp } from '../../../src/work/follow-ups.js';
import { WorkByItself } from './work-by-itself.js';

// The rules of a piece of work by themselves, with no server: `work by itself`, and "it" from then on. Its
// flow is the one that the features say under their names.

/** What a step of the scenario had its agent told, for a later one to compare with. */
class Untold {
  readonly all: Instruction[] = [];
}

/** What an agent is told when it goes on without its session. It is no move of the work. */
class Introduction {
  told: Instruction | null = null;
}

/** What became of a handoff that came too late. `null`: it was taken. */
class Late {
  refusal: Refusal | null = null;
}

function refusalOf(move: () => void): Refusal | null {
  try {
    move();
    return null;
  } catch (error) {
    if (error instanceof Refusal) return error;
    throw error;
  }
}

const bench = (world: TFlowWorld) => world.its(WorkByItself);

const told = (world: TFlowWorld): Instruction =>
  world.its(Introduction).told ?? bench(world).lastTold;

// The work, and where it stands

Given('work by itself, whose agent is on the step {string}', (world: TFlowWorld, step: string) => {
  bench(world).comesTo(step);
  expect(bench(world).work.state).toBe('working');
  bench(world).looksFromHere();
});

Given('work by itself, that waits at the gate {string}', (world: TFlowWorld, gate: string) => {
  bench(world).comesTo(gate);
  expect(bench(world).work.state).toBe('waiting');
  bench(world).looksFromHere();
});

Given('work by itself, that the human described as:', (world: TFlowWorld, text: DocString) => {
  bench(world).isDescribedAs(`${text}`);
});

Given('work by itself, from the link {string}', (world: TFlowWorld, url: string) => {
  bench(world).isFrom(url);
});

Given(
  'work by itself, from the link {string}, which was taken once and would not be now',
  (world: TFlowWorld, url: string) => {
    bench(world).isFromAnOldLink(url);
  },
);

Given('the human added to it: {string}', (world: TFlowWorld, note: string) => {
  bench(world).is({ note });
});

Given(
  'the file {string} came with it, which its agent finds at {string}',
  (world: TFlowWorld, name: string, path: string) => {
    bench(world).cameWith({ name, path });
  },
);

Given(
  'its flow says of the step {string}: {string}',
  (world: TFlowWorld, step: string, guidance: string) => {
    bench(world).isToldAt(step, guidance);
  },
);

Given(
  'its flow has the step {string} of the agent after the gate {string}',
  (world: TFlowWorld, step: string, gate: string) => {
    bench(world).goesOnAfter(gate, step);
  },
);

/** From then on its runtime can pick it up again after a restart. */
Given('its agent has begun on it', (world: TFlowWorld) => {
  bench(world).work.record.agentReference = 'puppet:work-1';
});

Given('which command that was is not known any more', (world: TFlowWorld) => {
  expect(bench(world).work.state).toBe('interrupted');
  bench(world).work.record.command = null;
});

// What happens to it

When('it begins/began', (world: TFlowWorld) => {
  expect(bench(world).work.state).toBe('working');
});

When('its agent hands/handed over the step {string}', (world: TFlowWorld, step: string) => {
  const { work } = bench(world);
  expect(work.place.step.name).toBe(step);
  bench(world).looksFromHere();
  work.handOver({ id: `handoff of ${step}`, title: 'Done' });
});

When('a handoff arrives that its agent made before that gate opened', (world: TFlowWorld) => {
  const late = () => bench(world).work.handOver({ id: 'a late handoff', title: 'Done twice' });
  world.its(Late).refusal = refusalOf(late);
});

When('its agent gives/gave it the title {string}', (world: TFlowWorld, title: string) => {
  bench(world).work.isNamed(title);
});

When('it is/was approved', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.approve(null);
});

When('it is/was approved with the note {string}', (world: TFlowWorld, note: string) => {
  bench(world).looksFromHere();
  bench(world).work.approve(note);
});

When('changes to it are/were asked for: {string}', (world: TFlowWorld, note: string) => {
  bench(world).looksFromHere();
  bench(world).work.requestChanges(note);
});

When('it is/was paused', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.pause();
});

When('it is/was resumed', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.resume();
});

When('it is/was started now', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.startNow();
});

When('its agent fails/failed with {string}', (world: TFlowWorld, error: string) => {
  bench(world).looksFromHere();
  bench(world).work.fail(error);
});

When('it is/was retried', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.retry();
});

When('T-Flow takes/took it up again', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.recover();
});

When('T-Flow takes/took it up again, with no place for its agent', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.recover(false);
});

When('its agent is/was in the middle of {string}', (world: TFlowWorld, title: string) => {
  bench(world).work.startsTool({ call: 'call-1', tool: 'Bash', title, parent: null });
});

When(
  'its agent is/was refused, since the weekly limit of the plan is/was reached',
  (world: TFlowWorld) => {
    bench(world).looksFromHere();
    bench(world).work.reachedLimit({ which: 'weekly', resetsAt: null });
  },
);

When('that limit is/was taken to have reset', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.goOnAfterLimit(false);
});

/** As the server does it: the agent has to be free to read by then, and gets what waited. */
When('the human has it read {string} now', (world: TFlowWorld, text: string) => {
  const { work } = bench(world);
  bench(world).looksFromHere();
  work.makesWayForMail();
  expect(work.canRead).toBe(true);
  work.read({ id: 'message-1', text, attachments: [], files: [] });
});

// Where it can go on

When('its worktree is/was found to be gone', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.lostItsWorktree('Its worktree is gone.');
});

/** Another than the one that the work began with. */
const COMMIT_ANEW = 'def456';

const anew = (branch: string, worktree: string, leftAt: string | null = null) =>
  ({ kind: 'anew', workspace: { branch, worktree, baseCommit: COMMIT_ANEW }, leftAt }) as const;

When(
  'it is retried in a new worktree of the branch {string}, at {string}, with the old files left at {string}',
  (world: TFlowWorld, branch: string, worktree: string, leftAt: string) => {
    bench(world).looksFromHere();
    bench(world).work.retry(anew(branch, worktree, leftAt));
  },
);

When(
  'it is/was retried, and there is/was nothing to go on from: {string}',
  (world: TFlowWorld, why: string) => {
    bench(world).looksFromHere();
    bench(world).work.retry({ kind: 'lost', why });
  },
);

/** The human writes to its agent at a gate, which has no Retry. */
When(
  'the human writes to its agent, for which a new worktree of the branch {string} was made at {string}',
  (world: TFlowWorld, branch: string, worktree: string) => {
    bench(world).looksFromHere();
    bench(world).work.isAt(anew(branch, worktree));
  },
);

When('the human writes to its agent, whose worktree is there', (world: TFlowWorld) => {
  bench(world).looksFromHere();
  bench(world).work.isAt({ kind: 'there' });
});

// What its agent could not be told

/** "That" is what its agent was to be told last. */
Given(
  'its agent could not be told that, and failed with {string}',
  (world: TFlowWorld, error: string) => {
    const { work, lastTold } = bench(world);
    world.its(Untold).all.push(lastTold);
    work.fail(error, lastTold);
  },
);

Given(
  'its agent could not be told that, since its repository had just gone',
  (world: TFlowWorld) => {
    const { work, lastTold } = bench(world);
    world.its(Untold).all.push(lastTold);
    work.couldNotHear(lastTold);
  },
);

Given(
  'its agent could not be told {string}, and failed with {string}',
  (world: TFlowWorld, text: string, error: string) => {
    bench(world).work.fail(error, { text, holdsOutsideText: false });
  },
);

Given(
  'its agent could not be told {string}, which are words from outside, and failed with {string}',
  (world: TFlowWorld, text: string, error: string) => {
    bench(world).work.fail(error, { text, holdsOutsideText: true });
  },
);

Given(
  'the message {string} could not reach its agent, since its repository had just gone',
  (world: TFlowWorld, text: string) => {
    const { work, instructions } = bench(world);
    work.couldNotHear(instructions.ofUnreadMessage({ text, files: [] }));
  },
);

Given(
  'the message {string} could not reach its agent, with a file {string} that is at {string}',
  (world: TFlowWorld, text: string, name: string, path: string) => {
    const { work, instructions } = bench(world);
    work.couldNotHear(instructions.ofUnreadMessage({ text, files: [{ name, path }] }));
  },
);

Given(
  'the answer {string} to its question {string} could not reach its agent',
  (world: TFlowWorld, answer: string, question: string) => {
    const { work, instructions } = bench(world);
    work.couldNotHear(instructions.ofUnheardAnswer(asked('question', question), { text: answer }));
  },
);

Given(
  'the option {string}, picked for its question {string}, could not reach its agent',
  (world: TFlowWorld, option: string, question: string) => {
    const { work, instructions } = bench(world);
    work.couldNotHear(instructions.ofUnheardAnswer(asked('question', question), { option }));
  },
);

Given(
  'the answer {string} could not reach its agent, which had asked to be allowed {string}',
  (world: TFlowWorld, option: string, question: string) => {
    const { work, instructions } = bench(world);
    work.couldNotHear(instructions.ofUnheardAnswer(asked('permission', question), { option }));
  },
);

const asked = (kind: KeptQuestion['kind'], question: string): KeptQuestion => ({
  id: 'question-1',
  kind,
  question,
  detail: null,
  options: [],
});

/** It is told this before anything else, however the work goes on. */
When('its agent has to go on without the session that it had', (world: TFlowWorld) => {
  world.its(Introduction).told = bench(world).takenOver();
});

// What came of it

Then('its state is {string}', (world: TFlowWorld, state: string) => {
  expect(bench(world).work.state).toBe(state);
});

Then('that handoff is refused with the code {string}', (world: TFlowWorld, code: string) => {
  expect(world.its(Late).refusal?.code).toBe(code);
});

Then('the work by itself still waits at the gate {string}', (world: TFlowWorld, gate: string) => {
  const { state, place } = bench(world).work;
  expect({ state, at: place.step.name }).toEqual({ state: 'waiting', at: gate });
});

Then('it says that it failed with {string}', (world: TFlowWorld, failure: string) => {
  expect(bench(world).work.record).toMatchObject({ state: 'failed', failure });
});

Then('it holds no place', (world: TFlowWorld) => {
  expect(bench(world).placesHeld).toBe(0);
});

Then(
  'it is on the branch {string}, in the worktree {string}',
  (world: TFlowWorld, branch: string, worktree: string) => {
    expect(bench(world).work.record).toMatchObject({ branch, worktree });
  },
);

Then(
  'what it changes counts from the commit that the new worktree began with',
  (world: TFlowWorld) => {
    expect(bench(world).work.record.baseCommit).toBe(COMMIT_ANEW);
  },
);

Then('its session says once that it failed', (world: TFlowWorld) => {
  const markers = bench(world).transcript.of('marker');
  expect(markers.filter((marker) => marker.startsWith('failed'))).toHaveLength(1);
});

/** Whether it waited as such words or not, and with nothing kept to be told once more. */
Then('its agent is told just that, and nothing is left to tell it', (world: TFlowWorld) => {
  expect(bench(world).lastTold).toEqual(world.its(Untold).all.at(-1));
  expect(bench(world).work.record.briefing).toBeNull();
});

Then('its agent is told, word for word:', (world: TFlowWorld, text: DocString) => {
  expect(told(world).text).toBe(`${text}`);
});

Then('what its agent is told contains each of these:', (world: TFlowWorld, table: DataTable) => {
  for (const [text] of table.raw()) expect(told(world).text).toContain(text);
});

Then('what its agent is told contains none of these:', (world: TFlowWorld, table: DataTable) => {
  for (const [text] of table.raw()) expect(told(world).text).not.toContain(text);
});

Then('what its agent is told contains {string} once', (world: TFlowWorld, text: string) => {
  expect(told(world).text.split(text)).toHaveLength(2);
});

Then('it is told as words from outside', (world: TFlowWorld) => {
  expect(told(world).holdsOutsideText).toBe(true);
});

Then('it is told as the words of T-Flow and the human', (world: TFlowWorld) => {
  expect(told(world).holdsOutsideText).toBe(false);
});

/** From the move that the scenario is about. */
Then('nothing follows', (world: TFlowWorld) => {
  expect(bench(world).followed).toEqual([]);
});

function inWords({ kind }: FollowUp): string {
  switch (kind) {
    case 'instruct':
      return 'its agent is told something';
    case 'tell':
      return 'its agent is given a message';
    case 'answer':
      return 'its agent is given an answer';
    case 'interrupt':
      return 'its agent is stopped';
    case 'dismiss':
      return 'its agent is let go';
    case 'release-worktree':
      return 'its worktree is given up';
    case 'discard-files':
      return 'its files are thrown away';
    default: {
      const unknown: never = kind;
      return unknown;
    }
  }
}

/** All of it, by the move that the scenario is about. */
Then('this follows, in this order:', (world: TFlowWorld, table: DataTable) => {
  expect(bench(world).followed.map(inWords)).toEqual(table.raw().flat());
});

Then('its agent was told {string} once in all', (world: TFlowWorld, text: string) => {
  const heard = bench(world).instructed.filter((instruction) => instruction.text.includes(text));
  expect(heard).toHaveLength(1);
});

// A question, and what its runtime knows it by

class Asked {
  question: object | null = null;
}

When(
  'its agent asks/asked to be allowed {string}, which its runtime knows as {string}',
  (world: TFlowWorld, question: string, reference: string) => {
    const options = [{ label: 'Allow once', description: null }];
    const draft = { kind: 'permission', question, detail: null, options, reference } as const;
    world.its(Asked).question = bench(world).work.asks(draft);
  },
);

When('the human answers it with {string}', (world: TFlowWorld, option: string) => {
  bench(world).looksFromHere();
  bench(world).work.answer({ option });
});

Then(
  'the human is asked {string}, and nothing of what the runtime knows it by',
  (world: TFlowWorld, question: string) => {
    const asked = world.its(Asked).question;
    expect(asked).toMatchObject({ kind: 'permission', question });
    expect(asked).not.toHaveProperty('reference');
  },
);

Then(
  'its agent is given the answer {string} to {string}, which its runtime knows as {string}',
  (world: TFlowWorld, option: string, question: string, reference: string) => {
    expect(bench(world).followed).toMatchObject([
      { kind: 'answer', question: { question, reference }, answer: { option } },
    ]);
  },
);
