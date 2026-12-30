import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// Commands of which only so many run at once, over all agents: what agents start, and what runs of it. A
// check is known by its label: "check all unit" is the check "unit".

/** On a busy machine a program takes its time to start and to end. */
const PATIENT = { timeout: 10_000 };

/** The files of a worktree by which a scenario knows what a shell there did. */
const SAID = 'said.txt';
const OUTPUT = 'output.txt';
const ERRORS = 'errors.txt';
const PID = 'waiting.pid';

async function agentOf(world: TFlowWorld, title: string) {
  const { agents } = await world.tFlow();
  return agents.of({ id: world.work.called(title) });
}

/** What a file in the worktree of that work says by now. Empty until it is there. */
async function written(world: TFlowWorld, title: string, file: string): Promise<string> {
  const { works } = await world.tFlow();
  return works.written({ id: world.work.called(title) }, file);
}

Given('no command is heavy, as the settings name none', (world: TFlowWorld) => {
  world.startsWith({ heavy: null });
});

// How an agent starts a command

When(
  'the agent of {string} starts this:',
  async (world: TFlowWorld, title: string, command: DocString) => {
    await (await agentOf(world, title)).shell(`${command}`);
  },
);

/** All that it prints is kept, and its exit code after it. */
Given(
  'the agent of {string} started/starts {string}, and reads what comes of it',
  async (world: TFlowWorld, title: string, command: string) => {
    const agent = await agentOf(world, title);
    await agent.shell(`${command} > ${SAID} 2>&1; echo "exit $?" >> ${SAID}`);
  },
);

/** As one does who wants the output alone: to read it later, or to give it to another program. */
When(
  'the agent of {string} starts {string}, and keeps its output in one file and its errors in another',
  async (world: TFlowWorld, title: string, command: string) => {
    await (await agentOf(world, title)).shell(`${command} > ${OUTPUT} 2> ${ERRORS}`);
  },
);

/** Its shell has gone on, and the check runs. */
Given(
  'the agent of {string} left {string} running in the background',
  async (world: TFlowWorld, title: string, command: string) => {
    const agent = await agentOf(world, title);
    const { project } = await world.tFlow();
    await agent.shell(`(${command} > background.log 2>&1 &) ; echo gone on > ${SAID}`);
    await expect.poll(() => written(world, title, SAID), PATIENT).toBe('gone on\n');
    await expect.poll(() => project.slowChecks.running(), PATIENT).toHaveLength(1);
  },
);

Given(
  'the agent of {string} wrote the script {string}:',
  async (world: TFlowWorld, title: string, path: string, script: DocString) => {
    await (await agentOf(world, title)).writes(path, `${script}\n`);
  },
);

/** It waits for its turn, and the agent can end it before that. */
Given(
  'the agent of {string} waits to run {string}, which it can still give up',
  async (world: TFlowWorld, title: string, command: string) => {
    const { api } = await world.tFlow();
    const agent = await agentOf(world, title);
    await agent.shell(`${command} & echo $! > ${PID}; wait`);
    const heavy = async () => (await api.work(world.work.called(title))).heavy;
    await expect.poll(heavy, PATIENT).toEqual([{ command, state: 'waiting' }]);
    await expect.poll(() => written(world, title, PID), PATIENT).toMatch(/^\d+\n$/);
  },
);

When('the agent of {string} gives/gave it up', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  process.kill(Number(await written(world, title, PID)), 'SIGTERM');
  const heavy = async () => (await api.work(world.work.called(title))).heavy;
  await expect.poll(heavy, PATIENT).toEqual([]);
});

// How a check ends

When(
  'the check {string} ends with the exit code {int}',
  async (world: TFlowWorld, label: string, exitCode: number) => {
    const { project } = await world.tFlow();
    await expect.poll(() => project.slowChecks.running(), PATIENT).toContain(label);
    project.slowChecks.end(label, exitCode);
  },
);

When('the check {string} is killed', async (world: TFlowWorld, label: string) => {
  const { project } = await world.tFlow();
  await expect.poll(() => project.slowChecks.running(), PATIENT).toContain(label);
  project.slowChecks.kill(label);
});

/** Each in its turn, as soon as it runs. No other may run beside it. */
When(
  'these checks run alone and end, one after the other:',
  async (world: TFlowWorld, table: DataTable) => {
    const { project } = await world.tFlow();
    for (const [label = ''] of table.raw()) {
      await expect.poll(() => project.slowChecks.running(), PATIENT).toEqual([label]);
      project.slowChecks.end(label);
    }
  },
);

// What runs of it

Then('the check {string} runs, and no other', async (world: TFlowWorld, label: string) => {
  const { project } = await world.tFlow();
  await expect.poll(() => project.slowChecks.running(), PATIENT).toEqual([label]);
});

Then(
  'the checks {string} and {string} run, and no other',
  async (world: TFlowWorld, ...labels: string[]) => {
    const { project } = await world.tFlow();
    await expect.poll(() => project.slowChecks.running(), PATIENT).toEqual(labels.toSorted());
  },
);

/** All that ran in the scenario, those that have ended too. One that waits for its turn has not started. */
Then('these checks have started, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { project } = await world.tFlow();
  await expect.poll(() => project.slowChecks.started(), PATIENT).toEqual(table.raw().flat());
});

/** Of all agents together. */
Then(
  '{int} of {int} heavy commands run(s), and {int} wait(s)',
  async (world: TFlowWorld, running: number, limit: number, waiting: number) => {
    const { api } = await world.tFlow();
    const heavy = async () => (await api.project()).heavy;
    await expect.poll(heavy, PATIENT).toEqual({ limit, running, waiting });
  },
);

Then('T-Flow counts no heavy commands', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.project()).heavy).toBeNull();
});

/** All that it printed so far. An exit code is there only once it has ended. */
Then(
  'the agent of {string} reads this, and nothing else:',
  async (world: TFlowWorld, title: string, text: DocString) => {
    await expect.poll(() => written(world, title, SAID), PATIENT).toBe(`${text}\n`);
  },
);

/** The output is looked at once the errors are there. */
Then(
  'the errors of {string} say this, and its output says nothing:',
  async (world: TFlowWorld, title: string, text: DocString) => {
    await expect.poll(() => written(world, title, ERRORS), PATIENT).toBe(`${text}\n`);
    const { works } = await world.tFlow();
    expect(await works.file({ id: world.work.called(title) }, OUTPUT)).toBe('');
  },
);

// What a piece of work says of its own

Then(
  'the work {string} says of its heavy commands:',
  async (world: TFlowWorld, title: string, table: DataTable) => {
    const { api } = await world.tFlow();
    const heavy = async () => (await api.work(world.work.called(title))).heavy;
    await expect.poll(heavy, PATIENT).toEqual(table.hashes());
  },
);

Then(
  'the work {string} comes to say that this is happening now: {string}',
  async (world: TFlowWorld, title: string, words: string) => {
    const { api } = await world.tFlow();
    const live = async () => (await api.work(world.work.called(title))).live;
    await expect.poll(live, PATIENT).toBe(words);
  },
);
