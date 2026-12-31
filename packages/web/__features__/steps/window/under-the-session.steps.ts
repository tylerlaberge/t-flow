import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { EverySize } from './every-size';
import { isWhollyInView } from './in-view';

// The box to write to the agent with a lot in it, and how it is come to with the Tab key.

const sessionOf = ({ page }: Awaited<ReturnType<TFlowWorld['app']>>) =>
  page.getByRole('region', { name: "The agent's session" });

Given('the human put the cursor in the box to write to the agent', async (world: TFlowWorld) => {
  await (await world.app()).work.session.composer.click();
});

/** `Line 1 of the message.`, and so on. */
When(
  'the human types a message of {int} lines in the box',
  async (world: TFlowWorld, count: number) => {
    const { composer } = (await world.app()).work.session;
    const lines = Array.from({ length: count }, (_, at) => `Line ${at + 1} of the message.`);
    await composer.fill(lines.join('\n'));
  },
);

Then(
  'at each size these buttons under that box are wholly in view: {string}, {string}, {string}, {string}',
  async (world: TFlowWorld, ...names: string[]) => {
    const amiss = await world.its(EverySize).amiss(async (app) => {
      const buttons = names.map((name) =>
        // The key that does the same may stand after the name.
        sessionOf(app).getByRole('button', { name: new RegExp(`^${name}( esc)?$`) }),
      );
      const seen = await Promise.all(buttons.map(isWhollyInView));
      return names.filter((_, at) => !seen[at]).map((name) => `"${name}"`);
    });
    expectThat(amiss).toEqual([]);
  },
);

When(
  'the human goes on from the tab {string} with the Tab key',
  async (world: TFlowWorld, name: string) => {
    const { page } = await world.app();
    const tab = page.getByRole('tab', { name: new RegExp(`^${name}`) });
    await tab.focus();
    await expect(tab).toBeFocused();
    await page.keyboard.press('Tab');
  },
);

Then('the focus is in the session', async (world: TFlowWorld) => {
  await expect(sessionOf(await world.app()).locator(':focus')).toHaveCount(1);
});
