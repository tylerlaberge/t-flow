import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { Then } from 'quickpickle';

// What the top bar and the status bar say on every view, but for what waits on the human.

Then(
  'the top bar has the name {string}, with the version {string}',
  async (world: TFlowWorld, name: string, version: string) => {
    const { wordmark } = await world.app();
    await expect(wordmark).toBeVisible();
    await expect(wordmark).toHaveText(`${name}${version}`);
  },
);

Then('the top bar names the repository {string}', async (world: TFlowWorld, name: string) => {
  await expect((await world.app()).repository).toHaveText(name);
});

Then('the top bar has the link {string}', async (world: TFlowWorld, name: string) => {
  const { page } = await world.app();
  const link = page.getByRole('banner').getByRole('link', { name, exact: true });
  await expect(link).toBeVisible();
});

Then('the top bar marks "Board" as the view that is open', async (world: TFlowWorld) => {
  const app = await world.app();
  await expect(app.viewLink('Board')).toHaveAttribute('aria-current', 'page');
  await expect(app.viewLink('Flows')).not.toHaveAttribute('aria-current');
});

Then(
  'the status bar says of the link {string}, and the address of T-Flow',
  async (world: TFlowWorld, word: string) => {
    const { server } = await world.tFlow();
    const words = `${word} ${new URL(server.url).host}`;
    await expect((await world.app()).statusBar.getByText(words)).toBeVisible();
  },
);

Then('the status bar has the version {string}', async (world: TFlowWorld, version: string) => {
  const { statusBar } = await world.app();
  await expect(statusBar.getByText(version, { exact: true })).toBeVisible();
});

// The limits of the plan

/** All that it says, where "{time}" stands for how long until something: `2h 59m`. */
async function saysOfTheLimit(
  world: TFlowWorld,
  limit: Parameters<TFlowApp['limit']>[0],
  words: string,
): Promise<void> {
  const [before = '', after = ''] = words.split('{time}');
  const said = `${before.replaceAll(' ', '\\s+')}(\\d+m|\\d+h \\d\\dm|\\d+d \\d+h)${after}`;
  await expect((await world.app()).limit(limit)).toHaveText(new RegExp(`^${said}$`));
}

Then('the status bar says of the 5-hour limit {string}', (world: TFlowWorld, words: string) =>
  saysOfTheLimit(world, '5-hour limit', words),
);

Then('the status bar says of the weekly limit {string}', (world: TFlowWorld, words: string) =>
  saysOfTheLimit(world, 'Weekly limit', words),
);
