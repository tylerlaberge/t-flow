import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect as expectValue } from 'vitest';

// The limits of the Claude plan in the status bar: a meter for each.

const LIMITS = ['5-hour limit', 'Weekly limit'] as const;

/** All that is said of each, and how it is read out to who does not see it. A limit that is not in the table is not shown. */
Then(
  'the status bar shows these limits of the plan:',
  async (world: TFlowWorld, table: DataTable) => {
    const app = await world.app();
    const rows = table.hashes();
    expectValue(LIMITS.filter((name) => rows.some((row) => row.limit === name))).toHaveLength(
      rows.length,
    );
    for (const name of LIMITS) {
      const row = rows.find(({ limit }) => limit === name);
      if (row === undefined) {
        await expect(app.limit(name)).toBeHidden();
        continue;
      }
      await expect(app.limit(name)).toHaveText(row['it says'] ?? '');
      await expect(app.limit(name)).toHaveAttribute(
        'aria-valuetext',
        row['it is read out as'] ?? '',
      );
    }
  },
);

Then('the status bar shows no limit of the plan', async (world: TFlowWorld) => {
  const app = await world.app();
  await expect(app.statusBar).toBeVisible();
  for (const name of LIMITS) await expect(app.limit(name)).toBeHidden();
});

Then('both limits are wholly in view', async (world: TFlowWorld) => {
  const app = await world.app();
  for (const name of LIMITS) await expect(app.limit(name)).toBeInViewport({ ratio: 1 });
});
