import type { LimitUsage, PlanUsage } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { planUsageAnswer } from '../../fakes/recorded-messages.js';
import { Claude } from './claude.js';

// How much of the plan's limits is used: what Claude Code answers, how often it is asked, and what the human sees.

const MINUTE = 60_000;
/** What a real account was answered: 28% of the 5-hour limit, and 40% of the weekly one. */
const answersAsRecorded = async () => planUsageAnswer();

/** T-Flow as it follows the plan, from the moment that a step has it start. */
class PlanShown {
  /** What it was told to show, the oldest first. `null`: that it does not know. */
  readonly shown: (PlanUsage | null)[] = [];
  private stopIt: (() => void) | null = null;

  constructor(private readonly world: TFlowWorld) {
    this.claude.code.plan = answersAsRecorded;
  }

  async start(): Promise<void> {
    await this.claude.does(() => {
      this.stopIt = this.claude.runtime.followPlan((usage) => void this.shown.push(usage));
      void this.world.closing.add(async () => this.stop());
    });
  }

  stop(): void {
    this.stopIt?.();
  }

  async pass(minutes: number): Promise<void> {
    await this.claude.time.pass(minutes * MINUTE);
    await this.claude.isQuiet();
  }

  private get claude(): Claude {
    return this.world.its(Claude);
  }
}

// What Claude Code answers

/** The rest of the answer is as a real account was given it. A limit that the table does not name is not there. */
When(
  'Claude Code answers that this much of the plan is used:',
  async (world: TFlowWorld, table: DataTable) => {
    const plan = world.its(PlanShown);
    const limits = table.hashes().map(({ limit, used, 'resets at': resetsAt }) => [
      limit,
      {
        utilization: used === 'null' ? null : Number(used),
        resets_at: resetsAt === 'null' ? null : resetsAt,
      },
    ]);
    const answer = planUsageAnswer();
    world.its(Claude).code.plan = async () => ({
      ...answer,
      rate_limits: {
        ...answer.rate_limits,
        five_hour: null,
        seven_day: null,
        ...Object.fromEntries(limits),
      },
    });
    await plan.start();
  },
);

When(
  'Claude Code answers this when it is asked how much of the plan is used:',
  async (world: TFlowWorld, text: DocString) => {
    const plan = world.its(PlanShown);
    const answer = `${text}`.trim();
    world.its(Claude).code.plan = async () => (answer === '' ? undefined : JSON.parse(answer));
    await plan.start();
  },
);

Then('T-Flow shows this of the plan:', (world: TFlowWorld, table: DataTable) => {
  const { shown } = world.its(PlanShown);
  expect(shown).toHaveLength(1);
  const row = (name: string, limit: LimitUsage | null | undefined) =>
    limit ? [[name, `${limit.percent}%`, limit.resetsAt ?? '']] : [];
  const [usage] = shown;
  expect([...row('5-hour', usage?.fiveHour), ...row('weekly', usage?.week)]).toEqual(table.rows());
});

Then('T-Flow shows nothing of the plan', (world: TFlowWorld) => {
  expect(world.its(PlanShown).shown).toEqual([null]);
  expect(world.its(Claude).logged).toEqual([]);
});

// How often it is asked

Given('an agent runs', async (world: TFlowWorld) => {
  world.its(PlanShown);
  const claude = world.its(Claude);
  await claude.startAgent();
  await claude.does(() => claude.agent.instruct({ text: 'Go on.', holdsOutsideText: false }));
});

When('T-Flow starts, with no agent that runs', async (world: TFlowWorld) => {
  await world.its(PlanShown).start();
});

When('T-Flow starts to ask, and {int} minutes pass', async (world: TFlowWorld, minutes: number) => {
  await world.its(PlanShown).start();
  await world.its(PlanShown).pass(minutes);
});

When('another {int} minutes pass', (world: TFlowWorld, minutes: number) =>
  world.its(PlanShown).pass(minutes),
);

Given('T-Flow asked its process, and stopped before the answer came', async (world: TFlowWorld) => {
  const plan = world.its(PlanShown);
  const claude = world.its(Claude);
  let answer = () => {};
  claude.code.plan = () =>
    new Promise((resolve) => {
      answer = () => resolve(planUsageAnswer());
    });
  await plan.start();
  expect(claude.process.askedOfPlan).toBe(1);
  plan.stop();
  await claude.does(answer);
});

Given('Claude Code answers no more', (world: TFlowWorld) => {
  world.its(PlanShown);
  world.its(Claude).code.plan = async () => {
    throw new Error('no answer');
  };
});

Given('Claude Code answers again', (world: TFlowWorld) => {
  world.its(Claude).code.plan = answersAsRecorded;
});

Given('Claude Code never comes to an answer', (world: TFlowWorld) => {
  world.its(PlanShown);
  world.its(Claude).code.plan = () => new Promise(() => {});
});

Then(
  'the process of the agent was asked {int} time(s) how much of the plan is used',
  (world: TFlowWorld, times: number) => {
    const { processes } = world.its(Claude).code;
    const asked = processes.filter((process) => !process.isOnlyAsked);
    expect(asked.map(({ askedOfPlan }) => askedOfPlan)).toEqual([times]);
  },
);

const onlyAsked = (world: TFlowWorld) =>
  world.its(Claude).code.processes.filter((process) => process.isOnlyAsked);

Then('{int} processes were started only to ask', (world: TFlowWorld, count: number) => {
  const started = onlyAsked(world);
  expect(started).toHaveLength(count);
  // And no agent's process, nor one that is left running.
  expect(world.its(Claude).code.processes).toHaveLength(count);
  expect(started.every(({ isClosed }) => isClosed)).toBe(true);
});

Then('no process was started only to ask', (world: TFlowWorld) => {
  expect(onlyAsked(world)).toEqual([]);
});

// What the human sees

const showsNow = (world: TFlowWorld, fiveHour: number, week: number) => {
  expect(world.its(PlanShown).shown.at(-1)).toMatchObject({
    fiveHour: { percent: fiveHour },
    week: { percent: week },
  });
};

Then(
  'T-Flow shows that {int}% of the 5-hour limit and {int}% of the weekly one are used',
  (world: TFlowWorld, fiveHour: number, week: number) => showsNow(world, fiveHour, week),
);

Given(
  'T-Flow asked, and shows that {int}% of the 5-hour limit and {int}% of the weekly one are used',
  async (world: TFlowWorld, fiveHour: number, week: number) => {
    await world.its(PlanShown).start();
    showsNow(world, fiveHour, week);
  },
);

const doesNotKnow = (world: TFlowWorld) => {
  expect(world.its(PlanShown).shown.at(-1)).toBeNull();
};

Then('T-Flow shows that it does not know how much of the plan is used', doesNotKnow);

Given(
  'T-Flow asked twice, and shows that it does not know how much of the plan is used',
  async (world: TFlowWorld) => {
    await world.its(PlanShown).start();
    await world.its(PlanShown).pass(2);
    doesNotKnow(world);
  },
);

Then('T-Flow showed nothing of the plan, not even that it does not know', (world: TFlowWorld) => {
  expect(world.its(PlanShown).shown).toEqual([]);
});

Then('the log says {string}, and nothing else', (world: TFlowWorld, words: string) => {
  expect(world.its(Claude).logged).toEqual([words]);
});
