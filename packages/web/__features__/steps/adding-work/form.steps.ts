import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';

// The Add work form, in the browser. What it says of a link is in `link-in-form.steps.ts`.

const samples = new SampleFiles();

const formOf = async (world: TFlowWorld) => (await world.app()).addWork;

// Opening and shutting it

Given('the human is in the Add work form', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.openBoard();
  await app.addWorkButton.click();
  await expect(app.addWork.dialog).toBeVisible();
});

/** Opened as `t-flow start` opens it in that repository, which goes by its folder. */
Given(
  'the human is in the Add work form, with T-Flow opened in {string}',
  async (world: TFlowWorld, folder: string) => {
    const app = await world.app();
    await app.openBoardIn(folder);
    await app.addWorkButton.click();
    await expect(app.addWork.repository).toHaveValue(folder);
  },
);

Given(
  'the human shut the form with {string}, and opened it again',
  async (world: TFlowWorld, button: string) => {
    const { addWork, addWorkButton } = await world.app();
    await addWork.dialog.getByRole('button', { name: button, exact: true }).click();
    await expect(addWork.dialog).toBeHidden();
    await addWorkButton.click();
    await expect(addWork.dialog).toBeVisible();
  },
);

When('the human presses the key {string}', async (world: TFlowWorld, key: string) => {
  await (await world.app()).page.keyboard.press(key);
});

When('the human presses {string} in the form', async (world: TFlowWorld, button: string) => {
  const { dialog } = await formOf(world);
  await dialog.getByRole('button', { name: button, exact: true }).click();
});

Then('the Add work form is open', async (world: TFlowWorld) => {
  await expect((await formOf(world)).dialog).toBeVisible();
});

Then('the Add work form is shut', async (world: TFlowWorld) => {
  await expect((await formOf(world)).dialog).toBeHidden();
});

Then('the form contains the words {string}', async (world: TFlowWorld, words: string) => {
  await expect((await formOf(world)).dialog).toContainText(words);
});

// The work in words

When(
  'the human describes/described the work as {string}',
  async (world: TFlowWorld, description: string) => {
    await (await formOf(world)).description.fill(description);
  },
);

When(
  'the human describes/described the work like this:',
  async (world: TFlowWorld, words: DocString) => {
    await (await formOf(world)).description.fill(`${words}`);
  },
);

Then('the cursor is in its box {string}', async (world: TFlowWorld, name: string) => {
  const { dialog } = await formOf(world);
  await expect(dialog.getByRole('textbox', { name, exact: true })).toBeFocused();
});

// What goes with it

When('the human adds/added for the agent {string}', async (world: TFlowWorld, note: string) => {
  await (await formOf(world)).note.fill(note);
});

Then(
  'the box "Anything to add for the agent \\(optional)" of the form says {string}',
  async (world: TFlowWorld, note: string) => {
    await expect((await formOf(world)).note).toHaveValue(note);
  },
);

When('the human picks/picked the flow {string}', async (world: TFlowWorld, flow: string) => {
  await (await formOf(world)).flow(flow).check();
});

Then('the flow {string} is still picked', async (world: TFlowWorld, flow: string) => {
  await expect((await formOf(world)).flow(flow)).toBeChecked();
});

/** Every flow that is offered, in its order. */
Then('the form offers these flows:', async (world: TFlowWorld, table: DataTable) => {
  const form = await formOf(world);
  await expect(form.flows).toHaveCount(table.rows().length);
  for (const [at, { flow = '', shape = '', picked }] of table.hashes().entries()) {
    const offered = form.flows.nth(at);
    await expect(offered).toHaveAccessibleName(new RegExp(`^${flow} `));
    await expect(offered).toContainText(shape);
    await expect(offered).toBeChecked({ checked: picked === 'yes' });
  }
});

Then(
  'the form marks the flow {string} as the default, and no other',
  async (world: TFlowWorld, flow: string) => {
    const { dialog, flows } = await formOf(world);
    const marked = flows.filter({ has: dialog.page().getByText('Default', { exact: true }) });
    await expect(marked).toHaveCount(1);
    await expect(marked).toHaveAccessibleName(new RegExp(`^${flow} `));
  },
);

Then('the form offers no flows to pick from', async (world: TFlowWorld) => {
  const { dialog, flows } = await formOf(world);
  await expect(dialog).toBeVisible();
  await expect(flows).toHaveCount(0);
});

When('the human attaches/attached these files:', async (world: TFlowWorld, table: DataTable) => {
  const form = await formOf(world);
  const names = table.raw().flat();
  await form.fileInput.setInputFiles(names.map((name) => samples.path(name)));
  await expect(form.files).toContainText(names);
});

When('the human takes/took off the file {string}', async (world: TFlowWorld, name: string) => {
  await (await formOf(world)).removeFile(name).click();
});

/** Every file that will go with the work, in its order. */
Then('the form lists these files:', async (world: TFlowWorld, table: DataTable) => {
  const lines = table.hashes().map(({ file = '', size = '' }) => `${file}${size}`);
  await expect((await formOf(world)).files).toHaveText(lines);
});

When('the human names/named the branch {string}', async (world: TFlowWorld, branch: string) => {
  await (await formOf(world)).branch.fill(branch);
});

Then('the box for the branch says {string}', async (world: TFlowWorld, branch: string) => {
  await expect((await formOf(world)).branch).toHaveValue(branch);
});

// Starting

When('the human starts/started the work', async (world: TFlowWorld) => {
  await (await formOf(world)).start.click();
});

When(
  'the human presses Command and Enter in the description, or Control and Enter where there is no Command',
  async (world: TFlowWorld) => {
    await (await formOf(world)).description.press('ControlOrMeta+Enter');
  },
);

Then('"Start work" is off', async (world: TFlowWorld) => {
  await expect((await formOf(world)).start).toBeDisabled();
});

Then('"Start work" is on', async (world: TFlowWorld) => {
  await expect((await formOf(world)).start).toBeEnabled();
});

Then('the form says of the start {string}', async (world: TFlowWorld, words: string) => {
  await expect((await formOf(world)).whenItStarts).toHaveText(words);
});

Then('the form says nothing of the start', async (world: TFlowWorld) => {
  await expect((await formOf(world)).whenItStarts).toHaveText('');
});
