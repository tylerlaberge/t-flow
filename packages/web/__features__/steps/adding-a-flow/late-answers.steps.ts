import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ServerUnreachable } from '../../../src/services/api/api-refusal';
import { FormByItself } from './form-by-itself';

// The form by itself, with no page: a browser would end the request before a late answer reached it.

Given(
  'the human asked for a flow in the form, and shut it before the answer came',
  (world: TFlowWorld) => {
    const own = world.its(FormByItself);
    own.ask();
    own.form.close();
    expect(own.form.isOpen).toBe(false);
  },
);

Given('the human opened the form again', (world: TFlowWorld) => {
  const { form } = world.its(FormByItself);
  form.open();
  expect(form.isOpen).toBe(true);
});

When('the answer comes, with a flow', async (world: TFlowWorld) => {
  await world.its(FormByItself).getsTheFlow();
});

When('the request fails, since the server cannot be reached', async (world: TFlowWorld) => {
  await world.its(FormByItself).hearsOf(new ServerUnreachable());
});

Then('the server was told that nobody waits for the request', (world: TFlowWorld) => {
  expect(world.its(FormByItself).request.until.aborted).toBe(true);
});

Then('the form has no flow, and does not wait for Claude', (world: TFlowWorld) => {
  const { form } = world.its(FormByItself);
  expect(form.draft).toBeNull();
  expect(form.isWriting).toBe(false);
});

Then('the form tells no problem', (world: TFlowWorld) => {
  expect(world.its(FormByItself).form.problem).toBeNull();
});
