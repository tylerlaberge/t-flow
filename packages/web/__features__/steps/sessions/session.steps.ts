import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { SessionPane } from '@t-flow/testing/ui/session-pane';
import { type DocString, Then, When } from 'quickpickle';

// The session of an agent on the page of its work, as the human reads it: the line over it, what stands in
// it, and the buttons around it. The page of the work has to be open.

const session = async (world: TFlowWorld): Promise<SessionPane> => (await world.app()).work.session;

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The buttons of the session, by their names. "Interrupt" has its key written after it. */
const BUTTONS = {
  Follow: (pane: SessionPane) => pane.follow,
  'Fold all': (pane: SessionPane) => pane.foldAll,
  Interrupt: (pane: SessionPane) => pane.interrupt,
  Pause: (pane: SessionPane) => pane.pause,
  Resume: (pane: SessionPane) => pane.resume,
  Send: (pane: SessionPane) => pane.send('Send'),
  Queue: (pane: SessionPane) => pane.send('Queue'),
  Answer: (pane: SessionPane) => pane.send('Answer'),
};

async function buttonCalled(world: TFlowWorld, name: string) {
  const [, button] = Object.entries(BUTTONS).find(([known]) => known === name) ?? [];
  if (!button) throw new Error(`The session has no button "${name}".`);
  return button(await session(world));
}

When('the human presses {string} in the session', async (world: TFlowWorld, name: string) => {
  await (await buttonCalled(world, name)).click();
});

Then('the session has the button {string}', async (world: TFlowWorld, name: string) => {
  await expect(await buttonCalled(world, name)).toBeVisible();
});

Then('the session has no button {string}', async (world: TFlowWorld, name: string) => {
  await expect((await session(world)).log).toBeVisible();
  await expect(await buttonCalled(world, name)).toBeHidden();
});

// The line over it

Then('the line over the session is {string}', async (world: TFlowWorld, words: string) => {
  await expect((await session(world)).status).toHaveText(words);
});

/** The time is a clock that runs: `06:12`. */
Then(
  'the line over the session is {string}, and for how long',
  async (world: TFlowWorld, words: string) => {
    const line = new RegExp(`^${escaped(words)} · \\d+(:\\d\\d)+$`);
    await expect((await session(world)).status).toHaveText(line);
  },
);

// What stands in it

Then('the session shows {string}', async (world: TFlowWorld, text: string) => {
  await expect((await session(world)).log.getByText(text)).toBeVisible();
});

/** It may be there and folded away, or not at all. */
Then('the session does not show {string}', async (world: TFlowWorld, text: string) => {
  const { log } = await session(world);
  await expect(log).toBeVisible();
  await expect(log.getByText(text)).toBeHidden();
});

/** As they are broken on the page, one under the other, with nothing between them. */
Then('the session shows these lines:', async (world: TFlowWorld, lines: DocString) => {
  const { log } = await session(world);
  await expect.poll(async () => `\n${await log.innerText()}\n`).toContain(`\n${lines}\n`);
});

Then('the session shows that the agent said {string}', async (world: TFlowWorld, text: string) => {
  await expect((await session(world)).said(text)).toBeVisible();
});

Then(
  'in what the agent said, {string} is set in heavy type, and {string} as code',
  async (world: TFlowWorld, heavy: string, code: string) => {
    const said = (await session(world)).said(heavy);
    await expect(said.locator('strong')).toHaveText(heavy);
    await expect(said.locator('code')).toHaveText(code);
  },
);

// How far it is scrolled

When('the human scrolls up to {string}', async (world: TFlowWorld, text: string) => {
  const line = (await session(world)).log.getByText(text, { exact: true });
  await line.scrollIntoViewIfNeeded();
  await expect(line).toBeInViewport();
});

Then('{string} is in view at the end of the session', async (world: TFlowWorld, text: string) => {
  const { log } = await session(world);
  await expect(log.getByText(text)).toBeInViewport();
  await expect(log.getByRole('article').last()).toHaveText(text);
});

Then('{string} is in the session, and out of view', async (world: TFlowWorld, text: string) => {
  const line = (await session(world)).log.getByText(text);
  await expect(line).toBeAttached();
  await expect(line).not.toBeInViewport();
});
