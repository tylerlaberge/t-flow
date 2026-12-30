import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { FLOW_EXAMPLES } from '../../../src/stores/add-flow/flow-examples';
import { formOf, openForm } from './the-form';

// The Add a flow form, in the browser: opening it, its two boxes, its buttons, and leaving it.

// Opening and leaving it

Given('the human is on the Flows view', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.openFlows();
  await expect(app.flows.heading).toBeVisible();
});

Given('the human is in the Add a flow form', async (world: TFlowWorld) => {
  await openForm(world);
  await expect((await formOf(world)).dialog).toBeVisible();
});

When('the human opens the Add a flow form', async (world: TFlowWorld) => {
  await (await world.app()).flows.addFlow.click();
});

When('the human clicks beside the Add a flow form', async (world: TFlowWorld) => {
  await (await formOf(world)).clickBeside();
});

Then('the Add a flow form is shut', async (world: TFlowWorld) => {
  await expect((await formOf(world)).dialog).toBeHidden();
});

Then('the Add a flow form is still open', async (world: TFlowWorld) => {
  await expect((await formOf(world)).dialog).toBeVisible();
});

Then('the Add a flow form says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await formOf(world)).dialog).toContainText(words);
});

Then('the button "Add a flow" on the Flows view is off', async (world: TFlowWorld) => {
  await expect((await world.app()).flows.addFlow).toBeDisabled();
});

// Its boxes

When(
  'the human types/typed {string} in the box {string}',
  async (world: TFlowWorld, words: string, box: string) => {
    await (await formOf(world)).box(box).fill(words);
  },
);

When(
  'the human types/typed {string} after what the box {string} says',
  async (world: TFlowWorld, words: string, name: string) => {
    const box = (await formOf(world)).box(name);
    await box.press('ControlOrMeta+End');
    await box.pressSequentially(words);
  },
);

Then('the box {string} is empty', async (world: TFlowWorld, box: string) => {
  await expect((await formOf(world)).box(box)).toHaveValue('');
});

Then('the box {string} says {string}', async (world: TFlowWorld, box: string, words: string) => {
  await expect((await formOf(world)).box(box)).toHaveValue(words);
});

Then(
  'the box {string} has {string} and {string} in it',
  async (world: TFlowWorld, box: string, ...words: string[]) => {
    for (const each of words) {
      await expect((await formOf(world)).box(box)).toHaveValue(containing(each));
    }
  },
);

Then(
  'the box "Describe the flow" says what the example {string} says, and nothing else',
  async (world: TFlowWorld, name: string) => {
    const example = FLOW_EXAMPLES.find((one) => one.name === name);
    if (!example) throw new Error(`There is no example "${name}".`);
    await expect((await formOf(world)).description).toHaveValue(example.description);
  },
);

Then(
  'the box {string} has none of these in it, in capitals or not:',
  async (world: TFlowWorld, name: string, table: DataTable) => {
    const box = (await formOf(world)).box(name);
    await expect(box).not.toHaveValue('');
    const said = (await box.inputValue()).toLowerCase();
    for (const [words = ''] of table.raw()) expect(said).not.toContain(words.toLowerCase());
  },
);

/** It has the focus, so that no click is needed first. */
Then('the human can type in the box {string} at once', async (world: TFlowWorld, box: string) => {
  await expect((await formOf(world)).box(box)).toBeEnabled();
  await expect((await formOf(world)).box(box)).toBeFocused();
});

Then('the human can type in the box {string}', async (world: TFlowWorld, box: string) => {
  await expect((await formOf(world)).box(box)).toBeEnabled();
});

Then('the human cannot type in the box {string}', async (world: TFlowWorld, box: string) => {
  await expect((await formOf(world)).box(box)).toBeDisabled();
});

// Its buttons

When(
  'the human presses/pressed {string} in the Add a flow form',
  async (world: TFlowWorld, button: string) => {
    await (await formOf(world)).button(button).click();
  },
);

Then(
  'the button {string} of the Add a flow form is on',
  async (world: TFlowWorld, button: string) => {
    await expect((await formOf(world)).button(button)).toBeEnabled();
  },
);

Then(
  'the button {string} of the Add a flow form is off',
  async (world: TFlowWorld, button: string) => {
    await expect((await formOf(world)).button(button)).toBeDisabled();
  },
);

Then('the Add a flow form has no button {string}', async (world: TFlowWorld, button: string) => {
  const form = await formOf(world);
  await expect(form.dialog).toBeVisible();
  await expect(form.button(button)).toHaveCount(0);
});

// Its examples

When('the human takes/took the example {string}', async (world: TFlowWorld, example: string) => {
  await (await formOf(world)).example(example).click();
});

Then('the Add a flow form offers these examples:', async (world: TFlowWorld, table: DataTable) => {
  await expect((await formOf(world)).examples).toHaveText(table.raw().flat());
});

Then('each example is off', async (world: TFlowWorld) => {
  const { examples } = await formOf(world);
  await expect(examples).not.toHaveCount(0);
  for (const example of await examples.all()) await expect(example).toBeDisabled();
});

/** A text with these words in it, as Playwright takes one for a value. */
function containing(words: string): RegExp {
  return new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}
