import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { z } from 'zod';
import { only, SessionLines } from '../sessions/session-lines.js';

// What T-Flow answers to a message of the human's, taking one back, sending one now, and the files that go with
// one. "That message" is the one that the human just wrote, or just sent now.

const Receipt = z.object({ id: z.string(), state: z.enum(['delivered', 'queued']) });

const receiptOf = (world: TFlowWorld) => Receipt.parse(world.request.answer);

async function writes(world: TFlowWorld, text: string, attachments?: string[]): Promise<void> {
  const { api } = await world.tFlow();
  await world.request.send(api.say(world.work.id, text, { attachments }));
}

/** Both the human is told so, and the session says so: it is the last of those that wait. */
async function isQueued(world: TFlowWorld): Promise<void> {
  const { id, state } = receiptOf(world);
  expect(state).toBe('queued');
  const { api } = await world.tFlow();
  expect((await api.session(world.work.id)).queued.at(-1)?.id).toBe(id);
}

When(
  'the human writes {string} to the agent, with the file {string}',
  async (world: TFlowWorld, text: string, name: string) => {
    const { api } = await world.tFlow();
    const upload = await api.upload(new SampleFiles().path(name));
    await writes(world, text, [upload.id]);
  },
);

When('the human writes nothing but spaces to the agent', (world: TFlowWorld) =>
  writes(world, '   '),
);

When('the human writes to the agent of work that does not exist', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.say('no-such-work', 'Hello?'));
});

/** It is found by its words, whether it waits or was read. */
async function messageCalled(world: TFlowWorld, text: string): Promise<{ id: string }> {
  const { api } = await world.tFlow();
  const { entries, queued } = await api.session(world.work.id);
  const message = [...queued, ...only(entries, 'message')].find((one) => one.text === text);
  if (!message) throw new Error(`The human never wrote "${text}".`);
  return message;
}

When('the human takes back the message {string}', async (world: TFlowWorld, text: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.takeBack(world.work.id, await messageCalled(world, text)));
});

When('the human takes back a message that they never wrote', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.takeBack(world.work.id, { id: 'no-such-message' }));
});

When('the human sends the message {string} now', async (world: TFlowWorld, text: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.sendNow(world.work.id, await messageCalled(world, text)));
});

When('the human sends the one message that waits now', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const [message, ...others] = (await api.session(world.work.id)).queued;
  if (!message || others.length > 0) throw new Error('There is not one message that waits.');
  await world.request.send(api.sendNow(world.work.id, message));
});

When('the human sends a message now that they never wrote', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.sendNow(world.work.id, { id: 'no-such-message' }));
});

When('the human sends a message now to work that does not exist', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.sendNow('no-such-work', { id: 'no-such-message' }));
});

/** That is what the human is told, when they have sent it. */
Then('that message was read at once', (world: TFlowWorld) => {
  expect(receiptOf(world).state).toBe('delivered');
});

Then('that message is queued', isQueued);

/** The message as it stands in the session, once the agent has read it. */
Then(
  'the message {string} in the session has the file {string}, which the human added',
  async (world: TFlowWorld, text: string, name: string) => {
    const messages = await world.its(SessionLines).only('message');
    const files = messages.find((message) => message.text === text)?.attachments;
    expect(files?.map((file) => ({ name: file.name, by: file.by }))).toEqual([{ name, by: 'you' }]);
  },
);
