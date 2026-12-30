import { expect } from '@playwright/test';
import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';

// A browser without the key, and how it gets the key. For every other feature the browser has it.

Given('T-Flow opens the browser when it starts', (world: TFlowWorld) => {
  world.startsWith({ opensBrowser: true });
});

/** A page that is open stays open. */
const hasNoKey = async (world: TFlowWorld) => {
  const app = await world.app();
  await app.loseKey();
  expectThat(await app.page.context().cookies()).toEqual([]);
};

Given('the browser does not have the key', hasNoKey);

Given('the browser does not have the key any more', hasNoKey);

/** The file in the home folder of the developer. T-Flow makes another key when it starts without one. */
Given('the file with the key was deleted', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expectThat(await project.home.exists('key')).toBe(true);
  await project.home.delete('key');
});

// Getting somewhere

const ADDRESSES = {
  'the board': () => '/',
  'the Flows view': () => '/flows',
  'the work': (world: TFlowWorld) => `/work/${world.work.id}`,
};

/** Whatever the page may show there. */
When('the human goes/went to the address of {}', async (world: TFlowWorld, view: string) => {
  const [, address] = Object.entries(ADDRESSES).find(([known]) => known === view) ?? [];
  if (!address) throw new Error(`No step knows the address of "${view}".`);
  await (await world.app()).visit(address(world));
});

const opensWithKey = async (world: TFlowWorld) => (await world.app()).openWithKey();

/** The one that "t-flow start" and "t-flow status" print. */
When('the human opens/opened the address with the key', opensWithKey);

When('the human opens the address with the key in another tab', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  const tab = await (await world.app()).page.context().newPage();
  await tab.goto(server.urlWithKey);
});

/** The one address that T-Flow has opened a browser with. */
async function addressOpened(world: TFlowWorld): Promise<string> {
  const { project } = await world.tFlow();
  await expect.poll(() => project.addressesOpened()).toHaveLength(1);
  const [opened = ''] = await project.addressesOpened();
  return opened;
}

When(
  'the human comes to the page that T-Flow opened the browser with',
  async (world: TFlowWorld) => {
    await (await world.app()).page.goto(await addressOpened(world));
  },
);

When(
  'the human opens the board from quietloop\\/ledger, with no key in the address',
  async (world: TFlowWorld) => {
    const { project } = await world.its(Ledger).onTheBoard();
    if (project.id === null) throw new Error('T-Flow has no name for quietloop/ledger.');
    await (await world.app()).openBoardIn(project.id);
  },
);

// What the page says

Then(
  'the page says that it has no key, and that {string} prints the address with it',
  async (world: TFlowWorld, command: string) => {
    const { noKey } = await world.app();
    await expect(noKey.getByRole('heading')).toHaveText('This page has no key.');
    await expect(noKey).toContainText(
      'Run this in the repository, and open the address with the key that it prints:',
    );
    await expect(noKey.getByText(command, { exact: true })).toBeVisible();
  },
);

Then('the page does not say that it has no key', async (world: TFlowWorld) => {
  await expect((await world.app()).noKey).toHaveCount(0);
});

/** Asked of a page that says something already. The work is every piece that the scenario spoke of. */
Then(
  'neither the work, the bars of the app nor any banner is to be seen',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const { page, statusBar, linkLost, restored } = await world.app();
    const titles = (await api.listWork()).map((work) => work.title);
    expectThat(titles.length).toBeGreaterThan(0);
    for (const title of titles) await expect(page.getByText(title)).toHaveCount(0);
    for (const part of [page.getByRole('banner'), statusBar, linkLost, restored])
      await expect(part).toHaveCount(0);
  },
);

Then('the address of the page is that of T-Flow, and nothing more', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await expect.poll(async () => (await world.app()).page.url()).toBe(`${server.url}/`);
});

Then(
  'the key was not in the address that T-Flow opened the browser with',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    expectThat(server.key).not.toBe('');
    expectThat(await addressOpened(world)).not.toContain(server.key);
  },
);
