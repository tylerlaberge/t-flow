import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expectWhollyInView } from './in-view';

// What the page of a piece of work says of a pane that is behind the open tab, and what is in reach in the one
// that is not.

/** The amber of the design, which nothing has but what waits on the human. */
const AMBER = 'rgb(255, 194, 61)';

Then(
  'of the tabs only {string} is in the amber of what waits on the human',
  async (world: TFlowWorld, name: string) => {
    const { page } = await world.app();
    const tabs = page.getByRole('region', { name: 'About this work' }).getByRole('tab');
    const inAmber = async () => {
      const all = await tabs.all();
      const colors = await Promise.all(
        all.map((tab) => tab.evaluate((one) => getComputedStyle(one).color)),
      );
      const names = await tabs.allTextContents();
      return names.filter((_, at) => colors[at] === AMBER);
    };
    await expect.poll(inAmber).toEqual([name]);
  },
);

Then(
  'beside the queued message these buttons are wholly in view:',
  async (world: TFlowWorld, table: DataTable) => {
    const { page } = await world.app();
    for (const [name = ''] of table.raw())
      await expectWhollyInView(page.getByRole('button', { name, exact: true }), name);
  },
);
