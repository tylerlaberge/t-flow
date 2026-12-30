import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expectWhollyInView } from '../window/in-view';
import { whollyInViewAt } from '../window/widths';

// The decision, which stands under the handoff: its note, its buttons, and the line that says where each
// button leads.

const handoffOf = async (world: TFlowWorld) => (await world.app()).work.handoff;

const buttonOf = async (world: TFlowWorld, name: string) => {
  const { panel } = (await world.app()).work;
  // "Approve" has its keys written after it.
  const called = name === 'Approve' ? /^Approve/ : name;
  return panel
    .getByRole('group', { name: 'Your decision' })
    .getByRole('button', { name: called, exact: true });
};

Given(
  'the human pressed/presses {string} under the handoff',
  async (world: TFlowWorld, name: string) => {
    await (await buttonOf(world, name)).click();
  },
);

Given('the human wrote/writes the note {string}', async (world: TFlowWorld, note: string) => {
  await (await handoffOf(world)).note.fill(note);
});

When(
  'the human presses Command and Enter, or Control and Enter where there is no Command',
  async (world: TFlowWorld) => {
    await expect((await handoffOf(world)).approve).toBeVisible();
    await (await world.app()).page.keyboard.press('ControlOrMeta+Enter');
  },
);

/** All of them, in their order, by their names. */
Then('under the handoff are these buttons:', async (world: TFlowWorld, table: DataTable) => {
  const { panel } = (await world.app()).work;
  const buttons = panel.getByRole('group', { name: 'Your decision' }).getByRole('button');
  await expect(buttons).toHaveCount(table.raw().length);
  for (const [at, [name = '']] of table.raw().entries()) {
    await expect(buttons.nth(at)).toHaveAccessibleName(new RegExp(`^${name}( ⌘↵)?$`));
  }
});

Then('there is no decision to take', async (world: TFlowWorld) => {
  const { panel } = (await world.app()).work;
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('group', { name: 'Your decision' })).toHaveCount(0);
});

Then('under the handoff it says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await handoffOf(world)).whereItLeads).toContainText(words);
});

Then('the button {string} under the handoff is off', async (world: TFlowWorld, name: string) => {
  await expect(await buttonOf(world, name)).toBeDisabled();
});

Then('the button {string} under the handoff is on', async (world: TFlowWorld, name: string) => {
  await expect(await buttonOf(world, name)).toBeEnabled();
});

Then('the cursor is in the note', async (world: TFlowWorld) => {
  await expect((await handoffOf(world)).note).toBeFocused();
});

Then('the note still says {string}', async (world: TFlowWorld, note: string) => {
  await expect((await handoffOf(world)).note).toHaveValue(note);
});

/** What stands in the place of the buttons, once the human has decided. */
Then('the human is told of the decision: {string}', async (world: TFlowWorld, words: string) => {
  await expect((await handoffOf(world)).outcome).toHaveText(words);
});

// The next thing that waits

Then('the human is offered {string}', async (world: TFlowWorld, next: string) => {
  await expect((await handoffOf(world)).next).toHaveText(next);
});

When('the human follows that offer', async (world: TFlowWorld) => {
  await (await handoffOf(world)).next.click();
});

Then('the human is offered nothing next', async (world: TFlowWorld) => {
  const { outcome, next } = await handoffOf(world);
  await expect(outcome).toBeVisible();
  await expect(next).toHaveCount(0);
});

// While the handoff is long

When('the human scrolls to the end of the summary', async (world: TFlowWorld) => {
  const { summary } = await handoffOf(world);
  await summary.getByText('The last line of the plan.').scrollIntoViewIfNeeded();
  await expect(summary.getByText('The last line of the plan.')).toBeInViewport();
});

Then(
  'the buttons {string} and {string} are still in view',
  async (world: TFlowWorld, first: string, second: string) => {
    for (const name of [first, second]) {
      await expect(await buttonOf(world, name)).toBeInViewport();
    }
  },
);

Then(
  'the button {string} under the handoff is wholly in view',
  async (world: TFlowWorld, name: string) => {
    await expectWhollyInView(await buttonOf(world, name));
  },
);

Then(
  'at the widths {string} the button {string} under the handoff is wholly in view',
  async (world: TFlowWorld, widths: string, name: string) => {
    await whollyInViewAt(world, widths, await buttonOf(world, name));
  },
);

Then(
  'at the widths {string} what the human is told of the decision is wholly in view',
  async (world: TFlowWorld, widths: string) => {
    await whollyInViewAt(world, widths, (await handoffOf(world)).outcome);
  },
);

// What T-Flow has of it

Then(
  'the work is on the step {string}, in cycle {int}, with its agent working',
  async (world: TFlowWorld, step: string, cycle: number) => {
    const { api } = await world.tFlow();
    await expect
      .poll(async () => api.work(world.work.id))
      .toMatchObject({ step, cycle, state: 'working' });
  },
);

Then('the work is paused on the step {string}', async (world: TFlowWorld, step: string) => {
  await expect.poll(() => world.workNow()).toMatchObject({ step, state: 'paused' });
});

Then(
  'the work still waits at {string}, in cycle {int}',
  async (world: TFlowWorld, step: string, cycle: number) => {
    expect(await world.workNow()).toMatchObject({ step, cycle, state: 'waiting' });
  },
);

Then('its agent was told {string}', async (world: TFlowWorld, words: string) => {
  const { agents } = await world.tFlow();
  await expect.poll(() => agents.of(world.work).lastTold()).toContain(words);
});

Then('the work is done', async (world: TFlowWorld) => {
  await expect.poll(async () => (await world.workNow()).state).toBe('done');
});

// An approval that T-Flow refuses

Given(
  'T-Flow will refuse the approval, and say {string}',
  async (world: TFlowWorld, message: string) => {
    const { page } = await world.app();
    await page.route('**/api/work/*/approve', (route) =>
      route.fulfill({ status: 409, json: { error: { code: 'not_waiting', message } } }),
    );
  },
);

Then(
  '{string} stands there in the red of what went wrong, with no bar at its left',
  async (world: TFlowWorld, words: string) => {
    const why = (await world.app()).work.panel.getByText(words);
    await expect(why).toHaveCSS('color', 'rgb(255, 93, 120)');
    await expect(why).toHaveCSS('border-left-width', '0px');
  },
);

// A step that is the human's alone

Then(
  'the step says what the flow says of it: {string}',
  async (world: TFlowWorld, words: string) => {
    await expect((await handoffOf(world)).guidance).toHaveText(words);
  },
);

Then(
  'the step has the button {string}, which leads to {string}',
  async (world: TFlowWorld, name: string, address: string) => {
    const { panel } = (await world.app()).work;
    await expect(panel.getByRole('link', { name })).toHaveAttribute('href', address);
  },
);

Then('what the flow says of the step is wholly in view', async (world: TFlowWorld) => {
  await expectWhollyInView((await handoffOf(world)).guidance);
});

Then(
  'at the widths {string} what the flow says of the step is wholly in view',
  async (world: TFlowWorld, widths: string) => {
    await whollyInViewAt(world, widths, (await handoffOf(world)).guidance);
  },
);
