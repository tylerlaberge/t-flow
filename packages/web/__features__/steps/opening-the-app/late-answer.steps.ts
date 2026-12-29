import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { LateAnswer } from './late-answer';

// The app as it opens, while one of the answers that it asked for is still on its way.

Given('T-Flow has not answered yet about the {word}', (world: TFlowWorld, what: string) =>
  world.its(LateAnswer).holdBack(what),
);

When('T-Flow answered/answers about the {word}', (world: TFlowWorld, what: string) => {
  world.its(LateAnswer).letGo(what);
});

/** As `t-flow start` opens it in that repository, which goes by its folder. */
Given(
  'the human has the board open, with T-Flow opened in {string}',
  async (world: TFlowWorld, folder: string) => {
    await (await world.app()).openBoardIn(folder);
  },
);

/** On the view that they are on. */
Given('the human opened/opens the Add work form there', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.addWorkButton.click();
  await expect(app.addWork.dialog).toBeVisible();
});

// What is not said, and not on

Then('there is no pill in the top bar', async (world: TFlowWorld) => {
  const { attention, wordmark } = await world.app();
  await expect(wordmark).toBeVisible();
  await expect(attention).toHaveCount(0);
});

/** `no flows` or `3 flows`: neither of them, nor any other count. */
Then(
  'the Flows view does not say of the flows file how many flows it has',
  async (world: TFlowWorld) => {
    const { file } = (await world.app()).flows;
    await expect(file).toBeVisible();
    await expect(file).not.toContainText(/(no|\d+) flow/);
  },
);

Then('the button "Copy path" on the Flows view is off', async (world: TFlowWorld) => {
  await expect((await world.app()).flows.copyPath).toBeDisabled();
});

// What was asked for, and what came of it

Then(
  'the app has asked once for the project of {string}, and for no other',
  async (world: TFlowWorld, folder: string) => {
    const late = world.its(LateAnswer);
    await expect.poll(() => late.projectsAskedFor).toEqual([`?in=${folder}`]);
  },
);

Then(
  'there is one piece of work in all, and it is in {string}',
  async (world: TFlowWorld, name: string) => {
    const { api } = await world.tFlow();
    const repositories = await api.repositories();
    const nameOf = (id: string) => repositories.find((one) => one.id === id)?.name;
    await expect
      .poll(async () => (await api.listWork()).map(({ repository }) => nameOf(repository)))
      .toEqual([name]);
  },
);
