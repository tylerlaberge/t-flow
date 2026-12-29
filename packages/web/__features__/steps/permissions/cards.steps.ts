import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Then } from 'quickpickle';

// What the card of a permission tells of the call that the agent wants to make.

const permission = async (world: TFlowWorld) => (await world.app()).work.session.permission;

/** Controls and characters of no width, which a page draws as nothing. Line breaks are none of them. */
const NOT_SEEN = /(?![\n\t])[\p{Cc}\p{Cf}]/u;

/** As they are broken on the page, one under the other. No character in the card is one that is not seen. */
Then(
  'the permission shows the call as these lines:',
  async (world: TFlowWorld, call: DocString) => {
    const card = await permission(world);
    await expect(card).toBeVisible();
    const words = await card.innerText();
    expect(`\n${words}\n`).toContain(`\n${call}\n`);
    expect(words).not.toMatch(NOT_SEEN);
  },
);

/** Each text under a heading of its own, in this order. */
Then(
  'under the call the permission shows, and nothing else:',
  async (world: TFlowWorld, table: DataTable) => {
    const figures = (await permission(world)).getByRole('figure');
    const rows = table.hashes();
    await expect(figures).toHaveCount(rows.length);
    for (const [place, { heading = '', text = '', 'and says': note = '' }] of rows.entries()) {
      const figure = figures.nth(place);
      await expect(figure).toHaveAccessibleName(heading);
      const [, ...below] = (await figure.innerText()).split('\n').filter((line) => line !== '');
      expect(below).toEqual([...text.split('\n'), ...(note === '' ? [] : [note])]);
    }
  },
);

/** Once it is answered: the line of the answer is open, and has a text under that heading. */
Then(
  'the session shows of that call, under {string}: {string}',
  async (world: TFlowWorld, heading: string, text: string) => {
    const { log } = (await world.app()).work.session;
    const figure = log.getByRole('figure', { name: heading, exact: true });
    await expect(figure.getByText(text, { exact: true })).toBeVisible();
  },
);
