import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { WorkTab } from '@t-flow/testing/ui/work-page';
import { Given, Then, When } from 'quickpickle';

// The page of a piece of work: getting to it, its head, and its tabs. "The work" is the one that was spoken
// of last.

const TABS = [
  'Session',
  'Handoff',
  'Attachments',
  'Details',
  'History',
] as const satisfies readonly WorkTab[];

/** The tab that a scenario names. */
function tabCalled(name: string): (typeof TABS)[number] {
  const tab = TABS.find((one) => one === name);
  if (tab === undefined) throw new Error(`The page of a piece of work has no tab "${name}".`);
  return tab;
}

const ADDRESSES = {
  Session: 'session',
  Handoff: 'handoff',
  Attachments: 'attachments',
  Details: 'details',
  History: 'history',
} as const;

const TURNS = ['Agent', 'Your turn', 'Failed', 'Queued', 'Paused', 'Interrupted', 'Done'] as const;

function turnCalled(name: string): (typeof TURNS)[number] {
  const turn = TURNS.find((one) => one === name);
  if (turn === undefined) throw new Error(`The head of the page never says "${name}".`);
  return turn;
}

When('the human opens the page of {string}', async (world: TFlowWorld, title: string) => {
  await (await world.app()).openWork({ id: world.work.called(title) });
});

/** The address of the page names the tab. */
Given(
  'the human opened/opens the tab {string} of the work',
  async (world: TFlowWorld, tab: string) => {
    await (await world.app()).openWork(world.work, ADDRESSES[tabCalled(tab)]);
  },
);

Given('the human picked/picks the tab {string}', async (world: TFlowWorld, name: string) => {
  const tab = (await world.app()).work.tab(tabCalled(name));
  await expect(tab).toBeVisible();
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
});

Given('the tab {string} is open', async (world: TFlowWorld, tab: string) => {
  await expect((await world.app()).work.tab(tabCalled(tab))).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

Then('that tab is named in the address of the page', async (world: TFlowWorld) => {
  const { page, work } = await world.app();
  await expect(work.openTab).toHaveCount(1);
  // Its name may have a count after it: `Attachments 2`.
  const [name = ''] = ((await work.openTab.textContent()) ?? '').trim().split(/[\s\d]/);
  const tab = ADDRESSES[tabCalled(name)];
  await expect(page).toHaveURL(new RegExp(`[?&]tab=${tab}(&|$)`));
});

When('the human loads the page again', async (world: TFlowWorld) => {
  await (await world.app()).page.reload();
});

/** The whole of what is on it, with the count of what is in it: `Attachments 2`. */
Then('the tab {string} reads {string}', async (world: TFlowWorld, tab: string, words: string) => {
  await expect((await world.app()).work.tab(tabCalled(tab))).toHaveText(words);
});

Then('the open tab says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await world.app()).work.panel).toContainText(words);
});

Then('the open tab has the button {string}', async (world: TFlowWorld, button: string) => {
  const { panel } = (await world.app()).work;
  await expect(panel.getByRole('button', { name: button, exact: true })).toBeVisible();
});

/** The tag beside the title: whose turn it is, or what became of the work. */
Then('the head of the page says {string}', async (world: TFlowWorld, word: string) => {
  await expect((await world.app()).work.turn(turnCalled(word))).toBeVisible();
});

Then('the head of the page has no links', async (world: TFlowWorld) => {
  const { work } = await world.app();
  await expect(work.title).toBeVisible();
  await expect(work.links).toHaveCount(0);
});

Then(
  'the link {string} in the head of the page leads to {string}',
  async (world: TFlowWorld, name: string, address: string) => {
    await expect((await world.app()).work.link(name)).toHaveAttribute('href', address);
  },
);

Then('the tab of the browser is titled {string}', async (world: TFlowWorld, title: string) => {
  await expect((await world.app()).page).toHaveTitle(title);
});

When('the human presses the branch in the head of the page', async (world: TFlowWorld) => {
  await (await world.app()).work.branch.click();
});

Then(
  'the head of the page shows the branch {string}',
  async (world: TFlowWorld, branch: string) => {
    await expect((await world.app()).work.branch).toContainText(branch);
  },
);

Then('the clipboard has {string}', async (world: TFlowWorld, text: string) => {
  const app = await world.app();
  await expect.poll(() => app.clipboard()).toBe(text);
});

When(
  'the human presses {string} in the head of the page',
  async (world: TFlowWorld, name: string) => {
    const { page } = await world.app();
    const head = page.getByRole('main').getByRole('group', { name: 'This work' });
    await head.getByRole('button', { name, exact: true }).click();
  },
);

Then('the head of the page names no cycle', async (world: TFlowWorld) => {
  const { work } = await world.app();
  await expect(work.title).toBeVisible();
  await expect(work.cycle).toHaveCount(0);
});

Then('the head of the page shows {string}', async (world: TFlowWorld, cycle: string) => {
  await expect((await world.app()).work.cycle).toHaveText(cycle);
});
