import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { Given, Then, When } from 'quickpickle';

// The box under the session, where the human writes to the agent, and the messages that wait to be read.

const session = async (world: TFlowWorld) => (await world.app()).work.session;

Given('the human sent/sends {string} from the box', async (world: TFlowWorld, text: string) => {
  const pane = await session(world);
  await pane.say(text);
  await expect(pane.composer).toHaveValue('');
});

When('the human types {string} in the box', async (world: TFlowWorld, text: string) => {
  await (await session(world)).composer.pressSequentially(text);
});

When('the human presses Shift and Enter in the box', async (world: TFlowWorld) => {
  await (await session(world)).composer.press('Shift+Enter');
});

When('the human picks the file {string} to send', async (world: TFlowWorld, name: string) => {
  const pane = await session(world);
  await pane.fileInput.setInputFiles(new SampleFiles().path(name));
  await expect(pane.attached(name)).toBeVisible();
});

Then(
  'the box is called {string}, and says {string}',
  async (world: TFlowWorld, label: string, hint: string) => {
    const { composer } = await session(world);
    await expect(composer).toHaveAccessibleName(label);
    await expect(composer).toHaveAttribute('placeholder', hint);
  },
);

/** Two lines in it, and nothing after them. */
Then(
  'the box has the line {string}, and under it {string}',
  async (world: TFlowWorld, first: string, second: string) => {
    await expect((await session(world)).composer).toHaveValue(`${first}\n${second}`);
  },
);

Then('there is no box to write to the agent', async (world: TFlowWorld) => {
  const { log, composer } = await session(world);
  await expect(log).toBeVisible();
  await expect(composer).toBeHidden();
});

// What became of a message

Then(
  "the session shows {string} as the human's message",
  async (world: TFlowWorld, text: string) => {
    await expect((await session(world)).message(text)).toBeVisible();
  },
);

Then(
  "the session shows {string} as the human's message, with the file {string}",
  async (world: TFlowWorld, text: string, name: string) => {
    const message = (await session(world)).message(text);
    await expect(message).toBeVisible();
    await expect(message.getByRole('listitem')).toHaveText([name]);
  },
);

Then(
  'one message is shown as queued: {string}, which {string}',
  async (world: TFlowWorld, text: string, when: string) => {
    const { queued } = await session(world);
    await expect(queued).toHaveCount(1);
    await expect(queued.getByText(text, { exact: true })).toBeVisible();
    await expect(queued.getByText(when, { exact: true })).toBeVisible();
  },
);

Then('no message is shown as queued', async (world: TFlowWorld) => {
  const { log, queued } = await session(world);
  await expect(log).toBeVisible();
  await expect(queued).toHaveCount(0);
});

Given(
  'the human took/takes back the queued message {string}',
  async (world: TFlowWorld, text: string) => {
    const pane = await session(world);
    await pane.takeBack(text).click();
    await expect(pane.queued.filter({ hasText: text })).toHaveCount(0);
  },
);

Then(
  'the work has the one file {string}, which the human added',
  async (world: TFlowWorld, name: string) => {
    const { api } = await world.tFlow();
    const files = (await api.attachments(world.work.id)).map((file) => ({
      name: file.name,
      by: file.by,
    }));
    expect(files).toEqual([{ name, by: 'you' }]);
  },
);
