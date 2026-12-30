import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FlowAnswer } from '../../../src/flows/flow-answer.js';

// Where in an answer of Claude's the flow is. No flow here is whole, since none is read any further.

/** What Claude answered, to the end of its last line. */
class Answered {
  text = '';

  get flow(): string {
    return new FlowAnswer(this.text).yaml;
  }
}

When('Claude answers:', (world: TFlowWorld, answer: DocString) => {
  world.its(Answered).text = `${answer}\n`;
});

Then('the whole answer is taken for the flow', (world: TFlowWorld) => {
  const answered = world.its(Answered);
  expect(answered.flow).toBe(answered.text);
});

Then('this is taken for the flow:', (world: TFlowWorld, flow: DocString) => {
  expect(world.its(Answered).flow).toBe(`${flow}\n`);
});
