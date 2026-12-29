import { setTimeout as sleep } from 'node:timers/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ReportLine } from '../../../src/agents/claude/report-line.js';

// The line that the reports of one agent stand in, by itself.

const HANDS_OVER = 'the call that hands over';
const HANDOVER = 'the handover';

class Reports {
  readonly line = new ReportLine();
  readonly takenIn: string[] = [];
  /** What each report came to, for whoever made it. */
  readonly made = new Map<string, Promise<unknown>>();

  /** What `meanwhile` takes comes before the report is taken in. */
  add(report: string, meanwhile: () => Promise<void> = async () => {}): void {
    this.keep(
      report,
      this.line.add(async () => {
        await meanwhile();
        this.takenIn.push(report);
      }),
    );
  }

  handsOver(): void {
    this.keep(
      HANDOVER,
      this.line.addAfter(HANDS_OVER, async () => void this.takenIn.push(HANDOVER)),
    );
  }

  private keep(report: string, made: Promise<unknown>): void {
    this.made.set(report, made);
    // A step looks at what it came to later on.
    made.catch(() => {});
  }
}

Given(
  'the report {string} came, and takes a while to be taken in',
  (world: TFlowWorld, report: string) => {
    world.its(Reports).add(report, () => sleep(5));
  },
);

Given('the report {string} came, and is refused', (world: TFlowWorld, report: string) => {
  world.its(Reports).add(report, async () => {
    throw new Error('refused');
  });
});

When('the report {string} comes', (world: TFlowWorld, report: string) => {
  world.its(Reports).add(report);
});

When('the agent hands its step over', (world: TFlowWorld) => {
  world.its(Reports).handsOver();
});

Given(
  'the agent hands its step over, and T-Flow has not read the message that tells of that call',
  async (world: TFlowWorld) => {
    world.its(Reports).handsOver();
    await sleep(5);
    expect(world.its(Reports).takenIn).toEqual([]);
  },
);

When(
  'T-Flow reads that the agent said {string}, and then the message that tells of that call',
  (world: TFlowWorld, said: string) => {
    world.its(Reports).add(said);
    world.its(Reports).line.reach(HANDS_OVER);
  },
);

Given(
  'T-Flow has read the message that tells of the call with which the agent hands its step over',
  (world: TFlowWorld) => {
    world.its(Reports).line.reach(HANDS_OVER);
  },
);

/** All of them, soon: a call that is waited for in vain is let through after three seconds only. */
Then('these reports were taken in, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { made, takenIn } = world.its(Reports);
  await Promise.race([Promise.allSettled(made.values()), sleep(1_000)]);
  expect(takenIn).toEqual(table.raw().flat());
});

Then(
  'whoever made {string} is told that it was refused',
  async (world: TFlowWorld, report: string) => {
    await expect(world.its(Reports).made.get(report)).rejects.toThrow('refused');
  },
);
