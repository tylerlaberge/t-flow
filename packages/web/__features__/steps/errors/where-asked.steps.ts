import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { WhatWentWrong } from '@t-flow/testing/ui/what-went-wrong';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { clipboardHas, onlyErrorOf, PLACE_IN_THE_CODE } from './kept';

// What the app says where the human asked T-Flow for something that it did not do. It is a group of its own,
// named "What went wrong", with the reason, and for a failure that T-Flow did not foresee "Details" and "Copy".

const groupIn = (place: Locator | TFlowApp['page']) =>
  place.getByRole('group', { name: 'What went wrong', exact: true });

/** The one that is on the page. */
const wentWrong = async (world: TFlowWorld) => {
  const group = groupIn((await world.app()).page);
  await expect(group).toHaveCount(1);
  return new WhatWentWrong(group);
};

/** Each place where the app may say it. */
const PLACES: Record<string, (app: TFlowApp) => Locator> = {
  'the Add work form': ({ addWork }) => addWork.dialog,
  'the question for the folder': ({ addRepository }) => addRepository.dialog,
  'the question of trust': ({ trustQuestion }) => trustQuestion,
  'the decision': ({ work }) => work.panel.getByRole('group', { name: 'Your decision' }),
  'the session': ({ page }) => page.getByRole('region', { name: "The agent's session" }),
  'the Add a flow form': ({ addFlow }) => addFlow.dialog,
};

for (const [name, placeIn] of Object.entries(PLACES)) {
  /** To the letter, and in no other place. */
  Then(`${name} says what went wrong: {string}`, async (world: TFlowWorld, words: string) => {
    const group = groupIn(placeIn(await world.app()));
    await expect(new WhatWentWrong(group).reason).toHaveText(words);
    await wentWrong(world);
  });
}

Then(
  'the Add work form has among the words of what went wrong:',
  async (world: TFlowWorld, table: DataTable) => {
    const { dialog } = (await world.app()).addWork;
    const { reason } = new WhatWentWrong(groupIn(dialog));
    for (const [words = ''] of table.raw()) await expect(reason).toContainText(words);
  },
);

Then('the Add work form does not say {string}', async (world: TFlowWorld, words: string) => {
  const { dialog } = (await world.app()).addWork;
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText(words);
});

Then('it offers no details of that, and nothing to copy', async (world: TFlowWorld) => {
  const { reason, detailsButton, copy } = await wentWrong(world);
  await expect(reason).toBeVisible();
  await expect(detailsButton).toHaveCount(0);
  await expect(copy).toHaveCount(0);
});

// The details

Given('the details of what went wrong are not in view', async (world: TFlowWorld) => {
  const { detailsButton, details } = await wentWrong(world);
  await expect(detailsButton).toHaveAttribute('aria-expanded', 'false');
  await expect(details).toBeHidden();
});

When('the human presses "Details" beside what went wrong', async (world: TFlowWorld) => {
  await (await wentWrong(world)).detailsButton.click();
});

When('the human presses "Copy" beside what went wrong', async (world: TFlowWorld) => {
  await (await wentWrong(world)).copy.click();
});

Then(
  'the details of what went wrong are in view, with {string} and the places in the code of T-Flow',
  async (world: TFlowWorld, words: string) => {
    const { detailsButton, details } = await wentWrong(world);
    await expect(detailsButton).toHaveAttribute('aria-expanded', 'true');
    await expect(details).toBeVisible();
    await expect(details).toContainText(words);
    expectThat(await details.textContent()).toMatch(PLACE_IN_THE_CODE);
  },
);

Then(
  'the clipboard has what the form says went wrong, and under it the details that T-Flow keeps of it',
  async (world: TFlowWorld) => {
    const reason = await (await wentWrong(world)).reason.textContent();
    await clipboardHas(world, `${reason}\n${(await onlyErrorOf(world)).details}`);
  },
);

// A T-Flow that fails at all that it is asked to do, and what it sends then

class FullDisk {
  details = '';
}

/** Whatever changes something, and what it makes of a link. All else is still read. */
async function failsWith(world: TFlowWorld, why: string): Promise<void> {
  const details = `Error: ${why}\n    at async writeFile (node:internal/fs/promises:1200:14)\n    at async Moves.make (file:///t-flow/packages/server/dist/moves/moves.js:41:5)`;
  world.its(FullDisk).details = details;
  const error = { code: 'internal_error', message: `T-Flow failed to do this: ${why}`, details };
  const { page } = await world.app();
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const isForALink = new URL(request.url()).pathname === '/api/link';
    if (request.method() === 'GET' && !isForALink) return route.fallback();
    return route.fulfill({ status: 500, json: { error } });
  });
}

Given('T-Flow fails from now on with {string}', failsWith);

/** What it says then is that long, in words and with a path that nothing breaks. */
Given('T-Flow fails from now on with {int} characters', (world: TFlowWorld, length: number) => {
  const words = `ENOSPC: no space left on device, write '/repo/${'a-long-folder/'.repeat(8)}' `;
  return failsWith(world, words.repeat(Math.ceil(length / words.length)).slice(0, length));
});

Then(
  'there "Details" shows the details that T-Flow sent, and "Copy" puts both on the clipboard',
  async (world: TFlowWorld) => {
    const { details: sent } = world.its(FullDisk);
    const { page } = await world.app();
    const { reason, detailsButton, details, copy } = await wentWrong(world);
    await expect(details).toBeHidden();
    await detailsButton.click();
    await expect(details).toBeVisible();
    await expect.poll(() => details.textContent()).toBe(sent);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await copy.click();
    await clipboardHas(world, `${await reason.textContent()}\n${sent}`);
  },
);

// What the human does in these places

/** Nothing is said here of what becomes of it. */
When('the human tries to send {string} from the box', async (world: TFlowWorld, text: string) => {
  await (await world.app()).work.session.say(text);
});

Given(
  'the branch {string} was renamed to {string}',
  async (world: TFlowWorld, from: string, to: string) => {
    const { project } = await world.tFlow();
    await project.git('branch', '-m', from, to);
    expectThat(await project.branches()).not.toContain(from);
  },
);
