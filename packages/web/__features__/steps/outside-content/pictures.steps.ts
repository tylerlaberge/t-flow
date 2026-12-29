import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { OutsideRequests } from './outside-requests';

// Pictures that someone else's text wants to show in the app. The site pictures.example is no one's: a
// request to it would be one that the browser made because of that text.

Given('the browser is watched for what it asks of pictures.example', async (world: TFlowWorld) => {
  await world.its(OutsideRequests).watch((await world.app()).page);
});

Then('the browser asked pictures.example for nothing', (world: TFlowWorld) => {
  expect(world.its(OutsideRequests).asked).toEqual([]);
});

async function hasTheLink(text: Locator, name: string, address: string): Promise<void> {
  const link = text.getByRole('link', { name, exact: true });
  await expect(link).toHaveAttribute('href', address);
  await expect(link).toHaveAttribute('target', '_blank');
}

Then(
  'the summary has the link {string} to {string}, which opens in a tab of its own',
  async (world: TFlowWorld, name: string, address: string) => {
    await hasTheLink((await world.app()).work.handoff.summary, name, address);
  },
);

Then(
  'the words {string} have the link {string} to {string}, which opens in a tab of its own',
  async (world: TFlowWorld, words: string, name: string, address: string) => {
    await hasTheLink((await world.app()).work.session.said(words), name, address);
  },
);

/** Neither the summary of the handoff nor anything that the agent said. */
Then('the page draws no picture of what the agent wrote', async (world: TFlowWorld) => {
  const { session, handoff } = (await world.app()).work;
  await expect(session.log).toBeVisible();
  await expect(session.log.locator('img')).toHaveCount(0);
  await expect(handoff.summary.locator('img')).toHaveCount(0);
});
