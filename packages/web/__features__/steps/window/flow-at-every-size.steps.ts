import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { EverySize } from './every-size';
import { isWhollyInView } from './in-view';

// The flow of a piece of work, on its row and in the head of its page, at every size that a scenario names.

/** Without scrolling. A long name may be cut short in it, where it is there when pointed at. */
Then(
  'at each size the flow {string} in the head of the page is wholly in view',
  async (world: TFlowWorld, name: string) => {
    await expect((await world.app()).work.flow).toHaveText(name);
    const amiss = await world
      .its(EverySize)
      .amiss(async ({ work }) => ((await isWhollyInView(work.flow)) ? [] : ['it is not']));
    expectThat(amiss).toEqual([]);
  },
);

/** Each by itself. Nothing lies over it then, and no part of it is beyond the window. */
Then(
  'at each size the flow on each of these rows can be scrolled wholly into view:',
  async (world: TFlowWorld, table: DataTable) => {
    const titles = table.raw().flat();
    const app = await world.app();
    for (const title of titles) await expect(app.board.row(title).flow).toBeVisible();
    const amiss = await world.its(EverySize).amiss(async ({ board }) => {
      const lost: string[] = [];
      for (const title of titles) {
        const { flow } = board.row(title);
        const isThere = await flow.isVisible();
        if (isThere) await flow.scrollIntoViewIfNeeded();
        if (!isThere || !(await isWhollyInView(flow))) lost.push(`"${title}"`);
      }
      return lost;
    });
    expectThat(amiss).toEqual([]);
  },
);
