import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The links on a row of the board and on the page of the work, in the browser. "The row of the work" and
// "its details" are those of the work that was spoken of last.

/** Where a link has what a table says of it, by the heading of the column. */
const ATTRIBUTES = new Map([
  ['leads to', 'href'],
  ['says when pointed at', 'title'],
]);

/** Every link of a list, in its order: its name first, and then what the columns after that say. */
async function areThese(links: Locator, table: DataTable): Promise<void> {
  const [[, ...columns] = []] = table.raw();
  await expect(links).toHaveText(table.rows().map(([name = '']) => name));
  for (const [at, [, ...values]] of table.rows().entries()) {
    for (const [index, column] of columns.entries()) {
      const attribute = ATTRIBUTES.get(column);
      if (attribute === undefined) throw new Error(`A link has no "${column}".`);
      await expect(links.nth(at)).toHaveAttribute(attribute, values[index] ?? '');
    }
  }
}

const rowOfTheWork = async (world: TFlowWorld) =>
  (await world.app()).board.row((await world.workNow()).title);

const namesIn = (list: string) => list.split(', ');

Given(
  'its agent handed over {string}, with the pull requests {int} to {int} of quietloop\\/switchyard',
  async (world: TFlowWorld, title: string, first: number, last: number) => {
    const { agents } = await world.tFlow();
    const links = Array.from({ length: last - first + 1 }, (_, at) => ({
      label: 'pull request',
      url: `https://github.com/quietloop/switchyard/pull/${first + at}`,
    }));
    await agents.of(world.work).handsOver({ title, links });
  },
);

Given('the rest of the work was done', async (world: TFlowWorld) => {
  const { works } = await world.tFlow();
  expect(await works.finish(world.work)).toMatchObject({ state: 'done' });
});

// On a row

Then(
  'the row {string} has these links:',
  async (world: TFlowWorld, title: string, table: DataTable) => {
    await areThese((await world.app()).board.row(title).links, table);
  },
);

Then('the row of the work has these links:', async (world: TFlowWorld, table: DataTable) => {
  await areThese((await rowOfTheWork(world)).links, table);
});

Then('the row of the work has no links', async (world: TFlowWorld) => {
  const { row, links } = await rowOfTheWork(world);
  await expect(row).toBeVisible();
  await expect(links).toHaveCount(0);
});

Then('each link on that row opens in a tab of its own', async (world: TFlowWorld) => {
  const { links } = await rowOfTheWork(world);
  await expect(links).not.toHaveCount(0);
  for (const link of await links.all()) await expect(link).toHaveAttribute('target', '_blank');
});

Then(
  'the row of the work shows the links {string} and then {string}',
  async (world: TFlowWorld, names: string, more: string) => {
    const row = await rowOfTheWork(world);
    await expect(row.links).toHaveText(namesIn(names));
    await expect(row.moreLinks).toHaveText(more);
  },
);

When(
  'the human presses {string} on the row of the work',
  async (world: TFlowWorld, more: string) => {
    await (await rowOfTheWork(world)).moreLinks.filter({ hasText: more }).click();
  },
);

// On the row of finished work

const finishedRow = async (world: TFlowWorld) =>
  (await world.app()).board.rowIn('Done today', (await world.workNow()).title);

When('the human unfolds "Done today"', async (world: TFlowWorld) => {
  await (await world.app()).board.showDone.click();
});

Then(
  'the row of the work under "Done today" shows the links {string} and then {string}',
  async (world: TFlowWorld, names: string, more: string) => {
    const row = await finishedRow(world);
    await expect(row.links).toHaveText(namesIn(names));
    await expect(row.links.first()).toBeVisible();
    await expect(row.moreLinks).toBeVisible();
    await expect(row.moreLinks).toHaveText(more);
  },
);

Then('no words on that row are drawn over what stands beside them', async (world: TFlowWorld) => {
  expect(await (await finishedRow(world)).coveredParts()).toEqual([]);
});

// On the page of the work

Given('the human is on the page of the work', async (world: TFlowWorld) => {
  await (await world.app()).openWork(world.work);
});

When('the human opens the page of the work', async (world: TFlowWorld) => {
  await (await world.app()).openWork(world.work);
});

When('the human opens the details of the work', async (world: TFlowWorld) => {
  await (await world.app()).openWork(world.work, 'details');
});

Then('the page of the work is open', async (world: TFlowWorld) => {
  const { page, work } = await world.app();
  await expect(work.title).toHaveText((await world.workNow()).title);
  await expect(page).toHaveURL(new RegExp(`/work/${world.work.id}(\\?|$)`));
});

Then('the heading of the page is {string}', async (world: TFlowWorld, title: string) => {
  await expect((await world.app()).work.title).toHaveText(title);
});

Then('the head of the page has these links:', async (world: TFlowWorld, table: DataTable) => {
  await expect((await world.app()).work.links).toHaveText(table.raw().flat());
});

When('the human presses {string} beside those links', async (world: TFlowWorld, more: string) => {
  await (await world.app()).work.moreLinks.filter({ hasText: more }).click();
});

/** Every one of them, each with its name and then its site. */
Then('its details list these links:', async (world: TFlowWorld, table: DataTable) => {
  const { work } = await world.app();
  await expect(work.fact('Links').getByRole('listitem')).toHaveText(table.raw().flat());
});

Then(
  'the link {string} in the details leads to {string}',
  async (world: TFlowWorld, name: string, address: string) => {
    const { work } = await world.app();
    const link = work.fact('Links').getByRole('link', { name });
    await expect(link).toHaveAttribute('href', address);
  },
);

Then(
  'the step has these buttons that open a link:',
  async (world: TFlowWorld, table: DataTable) => {
    const { work } = await world.app();
    const buttons = work.panel.getByRole('link', { name: /^Open / });
    await expect(buttons).toHaveText(table.raw().flat());
  },
);
