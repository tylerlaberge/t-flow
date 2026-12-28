import { expect, test } from '../../testers/fixtures.js';
import {
  BUG_FIX,
  BUG_FIX_WITH_A_GATE_ON_THE_TEST,
  NOT_YAML,
  RETURNS_NOWHERE,
  SPIKE,
  STAGE_WITH_NO_STEPS,
} from '../../testers/flow/written-flows.js';

// "Add a flow" opens a form with one box: describe the flow, and Claude writes it. The form then
// shows the flow as the Flows view draws one, and nothing is added until the developer says so.
// Before that they can have Claude change it, as often as they like.
//
// In these tests Claude is a puppet: `flowWriter.writes(...)` says what it answers.

const A_BUG_FIX =
  'A bug fix. The agent reproduces the bug in a failing test, then fixes it. I look the fix over.';

test.describe('opening the form', () => {
  test('from the Flows view, with the box ready to type in', async ({ app }) => {
    await app.openFlows();

    await app.flows.addFlow.click();

    await expect(app.addFlow.dialog).toBeVisible();
    await expect(app.addFlow.description).toBeFocused();
    await expect(app.addFlow.dialog).toContainText(
      'Say what the work is, what the agent does and where you want to approve. Claude writes the flow, and you see it before it is added.',
    );
  });

  test('Cancel, Close and Escape each shut it, and Claude is asked nothing', async ({
    app,
    flowWriter,
  }) => {
    await app.openFlows();

    await app.flows.addFlow.click();
    await app.addFlow.cancel.click();
    await expect(app.addFlow.dialog).toBeHidden();
    await app.flows.addFlow.click();
    await app.addFlow.close.click();
    await expect(app.addFlow.dialog).toBeHidden();
    await app.flows.addFlow.click();
    await app.page.keyboard.press('Escape');
    await expect(app.addFlow.dialog).toBeHidden();

    expect(await flowWriter.asked()).toEqual([]);
  });

  test('Write the flow is off until something is described', async ({ app }) => {
    await app.openFlows();
    await app.flows.addFlow.click();
    await expect(app.addFlow.write).toBeDisabled();

    await app.addFlow.description.fill(A_BUG_FIX);

    await expect(app.addFlow.write).toBeEnabled();
  });
});

test.describe('the examples', () => {
  test('are a flow for a GitHub issue and one for a one-off task', async ({ app }) => {
    await app.openFlows();
    await app.flows.addFlow.click();

    await expect(app.addFlow.examples).toHaveText(['GitHub issue', 'One-off task']);
  });

  test('one puts its description in the box, to send as it is or to change first', async ({
    app,
  }) => {
    await app.openFlows();
    await app.flows.addFlow.click();

    await app.addFlow.example('GitHub issue').click();

    await expect(app.addFlow.description).toHaveValue(/starts from a GitHub issue/);
    await expect(app.addFlow.description).toHaveValue(/I approve the plan/);
    await expect(app.addFlow.description).toBeFocused();
    await expect(app.addFlow.write).toBeEnabled();
  });

  test('the other describes a task in words, with one look at the end', async ({ app }) => {
    await app.openFlows();
    await app.flows.addFlow.click();

    await app.addFlow.example('One-off task').click();

    await expect(app.addFlow.description).toHaveValue(/A task I describe in my own words/);
    await expect(app.addFlow.description).toHaveValue(/I confirm the result/);
  });

  test('Claude is asked what the box says, the example’s words and what was typed after them', async ({
    app,
    flowWriter,
  }) => {
    await flowWriter.writes(SPIKE);
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.example('One-off task').click();
    const example = await app.addFlow.description.inputValue();
    await app.addFlow.description.fill(`${example} Run it on haiku.`);

    await app.addFlow.write.click();

    await expect(app.addFlow.draft).toBeVisible();
    const asked = await flowWriter.lastAsked();
    expect(asked).toContain('A task I describe in my own words');
    expect(asked).toContain('Run it on haiku.');
  });
});

test.describe('while Claude writes', () => {
  test('the form says so, holds the description still, and offers nothing to add', async ({
    app,
  }) => {
    await app.openFlows();
    await app.flows.addFlow.click();

    await app.addFlow.describe(A_BUG_FIX);

    await expect(app.addFlow.writing).toHaveText('Claude is writing the flow…');
    await expect(app.addFlow.description).toBeDisabled();
    await expect(app.addFlow.write).toBeDisabled();
    await expect(app.addFlow.add).toBeHidden();
    await expect(app.addFlow.draft).toBeHidden();
  });

  test('Cancel leaves the form, Claude is not waited for, and no flow is added', async ({
    app,
    api,
    flowWriter,
  }) => {
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.describe(A_BUG_FIX);
    await expect.poll(() => flowWriter.waiting()).toBe(1);

    await app.addFlow.cancel.click();

    await expect(app.addFlow.dialog).toBeHidden();
    await expect.poll(() => flowWriter.waiting()).toBe(0);
    expect((await api.flows()).flows).toHaveLength(3);
  });
});

test.describe('the flow Claude wrote', () => {
  test.beforeEach(async ({ app, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.describe(A_BUG_FIX);
    await expect(app.addFlow.draft).toBeVisible();
  });

  test('is shown with its name, what it is for and what it takes', async ({ app }) => {
    await expect(app.addFlow.draft.getByRole('heading', { name: 'Bug fix' })).toBeVisible();
    await expect(app.addFlow.draft).toContainText(
      'For a bug: reproduce it in a test, fix it, and have the fix looked over.',
    );
    await expect(app.addFlow.draft).toContainText('Takes a description');
  });

  test('sums up its shape in a line', async ({ app }) => {
    await expect(app.addFlow.draft).toContainText('2 stages · 3 steps · 1 gate');
  });

  test('is drawn as a timeline of its stages and steps, with who does each', async ({ app }) => {
    const timeline = app.addFlow.timeline;

    await expect(timeline.all).toHaveAccessibleName('Bug fix flow: 2 stages.');
    await expect(timeline.stageNames).toHaveText(['Reproduce', 'Fix']);
    await expect(timeline.nodes).toHaveCount(3);
    await expect(timeline.node('Write a failing test')).toHaveAccessibleName(
      'Write a failing test. Agent.',
    );
    await expect(timeline.node('Look it over')).toHaveAccessibleName('Look it over. You.');
  });

  test('is tabled, with what the agent is told at each step and where changes return', async ({
    app,
  }) => {
    const told = app.addFlow.step('Fix the bug');
    await expect(told).toContainText('Agent');
    await expect(told).toContainText('Make the failing test pass, then run the checks.');
    const gate = app.addFlow.step('Look it over');
    await expect(gate).toContainText('You');
    await expect(gate).toContainText('You judge the fix and the test that proves it.');
    await expect(gate).toContainText('back to Reproduce');
  });

  test('is not a flow yet: leaving the form adds nothing', async ({ app, project }) => {
    const file = await project.read('.t-flow/flows.yaml');

    await app.addFlow.close.click();

    await expect(app.addFlow.dialog).toBeHidden();
    await expect(app.flows.names).toHaveText(['GitHub issue', 'Quick fix', 'Hardened change']);
    expect(await project.read('.t-flow/flows.yaml')).toBe(file);
  });

  test('Add flow puts it in the file, shuts the form and shows it among the flows', async ({
    app,
    project,
  }) => {
    await app.addFlow.add.click();

    await expect(app.addFlow.dialog).toBeHidden();
    await expect(app.flows.names).toHaveText([
      'GitHub issue',
      'Quick fix',
      'Hardened change',
      'Bug fix',
    ]);
    await expect(app.flows.flow('Bug fix')).toContainText('2 stages · 3 steps · 1 gate');
    await expect(app.flows.file).toContainText('4 flows');
    expect(await project.read('.t-flow/flows.yaml')).toContain('  bug-fix:\n    name: Bug fix\n');
  });

  test('the new flow can be picked for work at once', async ({ app }) => {
    await app.addFlow.add.click();
    await expect(app.addFlow.dialog).toBeHidden();

    await app.addWorkButton.click();

    await expect(app.addWork.flow('Bug fix')).toContainText('takes a description');
  });

  test('Add flow says so when the flows file is not valid, and keeps the draft', async ({
    app,
    api,
    project,
  }) => {
    await project.writeFlows('flows:\n  broken:\n    name: Broken\n    stages: []\n');
    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();

    await app.addFlow.add.click();

    await expect(app.addFlow.problem).toContainText('.t-flow/flows.yaml is not valid');
    await expect(app.addFlow.problem).toContainText('Put the file right, then add the flow.');
    await expect(app.addFlow.draft).toBeVisible();
    await expect(app.addFlow.add).toBeEnabled();
  });
});

test.describe('What to change', () => {
  test.beforeEach(async ({ app, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.describe(A_BUG_FIX);
    await expect(app.addFlow.draft).toBeVisible();
  });

  test('Rewrite it is off with nothing to change', async ({ app }) => {
    await expect(app.addFlow.rewrite).toBeDisabled();

    await app.addFlow.changes.fill('I want to approve the test before the fix.');

    await expect(app.addFlow.rewrite).toBeEnabled();
  });

  test('has Claude write the flow again, and shows the new one in place of the old', async ({
    app,
    flowWriter,
  }) => {
    await app.addFlow.changes.fill('I want to approve the test before the fix.');

    await app.addFlow.rewrite.click();
    await expect(app.addFlow.writing).toHaveText('Claude is writing the flow…');
    await flowWriter.writes(BUG_FIX_WITH_A_GATE_ON_THE_TEST);

    await expect(app.addFlow.step('Approve the test')).toContainText('You');
    await expect(app.addFlow.draft).toContainText('2 stages · 4 steps · 2 gates');
    await expect(app.addFlow.changes).toHaveValue('');
  });

  test('Claude is told the flow as it stands, and the change', async ({ app, flowWriter }) => {
    await app.addFlow.changes.fill('I want to approve the test before the fix.');
    await flowWriter.writes(BUG_FIX_WITH_A_GATE_ON_THE_TEST);

    await app.addFlow.rewrite.click();

    await expect(app.addFlow.step('Approve the test')).toBeVisible();
    const asked = await flowWriter.lastAsked();
    expect(asked).toContain('name: Look it over');
    expect(asked).toContain('I want to approve the test before the fix.');
  });

  test('Add flow then adds the flow as it was last written', async ({ app, api, flowWriter }) => {
    await app.addFlow.changes.fill('I want to approve the test before the fix.');
    await flowWriter.writes(BUG_FIX_WITH_A_GATE_ON_THE_TEST);
    await app.addFlow.rewrite.click();
    await expect(app.addFlow.step('Approve the test')).toBeVisible();

    await app.addFlow.add.click();

    await expect(app.addFlow.dialog).toBeHidden();
    const added = (await api.flows()).flows.at(-1);
    expect(added?.stages.flatMap((stage) => stage.steps)).toHaveLength(4);
  });

  test('a rewrite that fails keeps the flow there was', async ({ app, flowWriter }) => {
    await app.addFlow.changes.fill('I want to approve the test before the fix.');
    await flowWriter.fails('Claude did not answer in time');

    await app.addFlow.rewrite.click();

    await expect(app.addFlow.problem).toContainText('Claude did not answer in time');
    await expect(app.addFlow.draft).toContainText('2 stages · 3 steps · 1 gate');
    await expect(app.addFlow.changes).toHaveValue('I want to approve the test before the fix.');
  });

  test('Start over goes back to the description, as it was written', async ({ app }) => {
    await app.addFlow.startOver.click();

    await expect(app.addFlow.draft).toBeHidden();
    await expect(app.addFlow.description).toHaveValue(A_BUG_FIX);
    await expect(app.addFlow.description).toBeEnabled();
    await expect(app.addFlow.write).toBeEnabled();
  });
});

test.describe('when it goes wrong', () => {
  test('Claude cannot be asked: the form says why, and keeps the description to try again', async ({
    app,
    flowWriter,
  }) => {
    await flowWriter.fails(
      'Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY',
    );
    await app.openFlows();
    await app.flows.addFlow.click();

    await app.addFlow.describe(A_BUG_FIX);

    await expect(app.addFlow.problem).toContainText('Claude is not signed in');
    await expect(app.addFlow.description).toHaveValue(A_BUG_FIX);
    await expect(app.addFlow.description).toBeEnabled();
    await expect(app.addFlow.write).toBeEnabled();
    await expect(app.addFlow.draft).toBeHidden();
  });

  test('Claude writes no flow T-Flow can run: the form says so, with what was wrong', async ({
    app,
    flowWriter,
  }) => {
    await flowWriter.writesEach([NOT_YAML, RETURNS_NOWHERE, STAGE_WITH_NO_STEPS]);
    await app.openFlows();
    await app.flows.addFlow.click();

    await app.addFlow.describe(A_BUG_FIX);

    await expect(app.addFlow.problem).toContainText(
      'Claude did not write a flow that T-Flow can run.',
    );
    await expect(app.addFlow.problem).toContainText('a stage needs at least one step');
    await expect(app.addFlow.write).toBeEnabled();
  });

  test('trying again asks Claude anew, and the problem goes away', async ({ app, flowWriter }) => {
    await flowWriter.fails('Claude did not answer in time');
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.describe(A_BUG_FIX);
    await expect(app.addFlow.problem).toBeVisible();
    await flowWriter.writes(BUG_FIX);

    await app.addFlow.write.click();

    await expect(app.addFlow.draft).toBeVisible();
    await expect(app.addFlow.problem).toBeHidden();
    expect(await flowWriter.asked()).toHaveLength(2);
  });
});

test.describe('the form, opened again', () => {
  test('starts empty: a draft that was left is gone', async ({ app, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    await app.openFlows();
    await app.flows.addFlow.click();
    await app.addFlow.describe(A_BUG_FIX);
    await expect(app.addFlow.draft).toBeVisible();
    await app.addFlow.close.click();

    await app.flows.addFlow.click();

    await expect(app.addFlow.description).toHaveValue('');
    await expect(app.addFlow.draft).toBeHidden();
  });
});
