import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';

// The question whether the human trusts the repository, in the browser. With no page it is in
// `question-by-itself.steps.ts`.

/** The trust that was given is forgotten with it. */
Given(
  'T-Flow was stopped, and started as if it had never asked whether the human trusts the repository',
  async (world: TFlowWorld) => {
    const { api, project, server } = await world.tFlow();
    await server.stop();
    project.forgetTrust();
    await server.startAndAsk();
    expect((await api.project()).trust.isGiven).toBe(false);
  },
);

// That it is asked

const asks = async (world: TFlowWorld) => {
  await expect((await world.app()).trustQuestion).toBeVisible();
};

Then('the app asks whether the human trusts the repository', asks);

Then('the app still asks whether the human trusts the repository', asks);

/** Looked at once the app knows which repository it is, and with that whether it is trusted. */
Then('the app does not ask whether the human trusts the repository', async (world: TFlowWorld) => {
  const { repository, trustQuestion } = await world.app();
  await expect(repository).toHaveText('quietloop/switchyard');
  await expect(trustQuestion).toHaveCount(0);
});

Then('behind the question is the heading {string}', async (world: TFlowWorld, heading: string) => {
  const { page } = await world.app();
  await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible();
});

// What it says

/** Told with the question to who hears the page read out as well: it is what describes the dialog. */
Then(
  'the app asks whether the human trusts the repository, and tells them just this about it:',
  async (world: TFlowWorld, text: DocString) => {
    const { project } = await world.repository();
    const lines = `${text}`.replace('{its folder}', project.directory).split('\n');
    await expect((await world.app()).trustQuestion).toHaveAccessibleDescription(lines.join(' '));
  },
);

Then('the question says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await world.app()).trustQuestion).toContainText(words);
});

Then('the question does not say {string}', async (world: TFlowWorld, words: string) => {
  const { trustQuestion } = await world.app();
  await expect(trustQuestion).toBeVisible();
  await expect(trustQuestion).not.toContainText(words);
});

const listCalled = ({ trustQuestion }: TFlowApp, name: string) =>
  trustQuestion.getByRole('list', { name, exact: true });

Then(
  'under {string} the question lists these, and no other:',
  async (world: TFlowWorld, name: string, table: DataTable) => {
    const { project } = await world.repository();
    const lines = table
      .raw()
      .map(([line = '']) => line.replace('{the folder for worktrees}', project.worktreesDirectory));
    const things = listCalled(await world.app(), name).getByRole('listitem');
    await expect(things).toHaveText(lines, { useInnerText: true });
  },
);

Then('{string} is all that the question has a list of', async (world: TFlowWorld, name: string) => {
  const { trustQuestion } = await world.app();
  await expect(trustQuestion.getByRole('list')).toHaveCount(1);
  await expect(listCalled(await world.app(), name)).toBeVisible();
});

Then(
  'the question shows the command of its one hook as these lines:',
  async (world: TFlowWorld, command: DocString) => {
    const hook = listCalled(await world.app(), 'Hooks').getByRole('listitem');
    await expect(hook).toHaveCount(1);
    const lines = hook.locator('p').last();
    await expect(lines).toHaveText(`${command}`, { useInnerText: true });
    expect(await lines.innerText()).toBe(`${command}`);
  },
);

// The focus, and whatever else the human may try before they answer

Then('the button "Trust this repository" of the question is on', async (world: TFlowWorld) => {
  await expect((await world.app()).trustButton).toBeEnabled();
});

Then(
  'the focus is on the button "Trust this repository" of the question',
  async (world: TFlowWorld) => {
    await expect((await world.app()).trustButton).toBeFocused();
  },
);

Then(
  'the focus is in the question, and not on its button "Trust this repository"',
  async (world: TFlowWorld) => {
    const { trustButton, trustQuestion } = await world.app();
    await expect(trustQuestion.locator(':focus')).toHaveCount(1);
    await expect(trustButton).not.toBeFocused();
  },
);

Given(
  'the human went to the button "Trust this repository" with the key {string}',
  async (world: TFlowWorld, key: string) => {
    const { page, trustButton } = await world.app();
    await page.keyboard.press(key);
    await expect(trustButton).toBeFocused();
  },
);

/** On the left edge of the window, half way down: the dialog stands in the middle. */
When('the human clicks beside the question', async (world: TFlowWorld) => {
  await (await world.app()).page.mouse.click(5, 300);
});

Then('T-Flow was not told that the human trusts the repository', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.project()).trust.isGiven).toBe(false);
});

// The answer

When('the human answers that they trust the repository', async (world: TFlowWorld) => {
  await (await world.app()).trustButton.click();
});

Given(
  'the human answered that they trust the repository, and the question went',
  async (world: TFlowWorld) => {
    const { trustButton, trustQuestion } = await world.app();
    await trustButton.click();
    await expect(trustQuestion).toBeHidden();
  },
);

Then('the human can open the Add work form from the top bar', async (world: TFlowWorld) => {
  const { addWork, addWorkButton } = await world.app();
  await addWorkButton.click();
  await expect(addWork.dialog).toBeVisible();
});
