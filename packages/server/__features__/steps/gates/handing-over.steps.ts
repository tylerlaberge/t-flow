import { handedOverIn } from '@t-flow/testing/features/handed-over';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// An agent hands its step over. Where a step says that it tries to, T-Flow may refuse it, and what comes of
// that is for the steps after it to say.

When('its agent tries to hand over {string}', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  await world.request.send(agents.of(world.work).handsOver({ title }));
});

When('its agent tries to hand over its step with no title', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  await world.request.send(agents.of(world.work).handsOver({ title: '' }));
});

When(
  'its agent tries to hand over {string}, with the file {string} of its worktree',
  async (world: TFlowWorld, title: string, path: string) => {
    const { agents } = await world.tFlow();
    await world.request.send(agents.of(world.work).handsOver({ title, attachments: [path] }));
  },
);

/** All of its title, its brief, its summary and its links. What the table leaves out has to be empty. */
Then('the handoff to judge is this:', async (world: TFlowWorld, table: DataTable) => {
  const { title, brief, summary, links } = (await world.workNow()).handoff ?? {};
  expect({ title, brief, summary, links }).toEqual({
    brief: null,
    summary: '',
    ...handedOverIn(table),
  });
});

Then(
  'that handoff is of the step {string} of the stage {string}, in cycle {int}',
  async (world: TFlowWorld, step: string, stage: string, cycle: number) => {
    expect((await world.workNow()).handoff).toMatchObject({ step, stage, cycle });
  },
);

Then('nobody has decided on that handoff yet', async (world: TFlowWorld) => {
  const { handoff } = await world.workNow();
  expect(handoff).not.toBeNull();
  expect(handoff?.decision).toBeNull();
});

Then('there is no handoff to judge', async (world: TFlowWorld) => {
  expect((await world.workNow()).handoff).toBeNull();
});

/** Every handoff of the work, the newest first. */
Then(
  'the newest handoff of the work is {string}, of the step {string}, and nobody judged it',
  async (world: TFlowWorld, title: string, step: string) => {
    const { api } = await world.tFlow();
    const [newest] = await api.handoffs(world.work.id);
    expect(newest).toMatchObject({ title, step, decision: null });
  },
);

Then(
  'the handoff of the step {string} was approved with the note {string}',
  async (world: TFlowWorld, step: string, note: string) => {
    const { api } = await world.tFlow();
    const handoff = (await api.handoffs(world.work.id)).find((one) => one.step === step);
    expect(handoff?.decision).toEqual({ kind: 'approved', note });
  },
);

Then(
  'the handoff of the step {string} was approved with no note',
  async (world: TFlowWorld, step: string) => {
    const { api } = await world.tFlow();
    const handoff = (await api.handoffs(world.work.id)).find((one) => one.step === step);
    expect(handoff?.decision).toEqual({ kind: 'approved', note: null });
  },
);
