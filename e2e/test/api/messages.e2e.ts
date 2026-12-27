import type { EntryOf } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// The human can message an agent at any time. A message is read at once when the agent can
// read it, and queued when it cannot: while a tool call runs, while the work is paused, before
// its agent has started. A queued message can be taken back until it is read.

test.describe('a message while the agent works', () => {
  test('is read at once between tool calls', async ({ api, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');

    const sent = await api.say(work.id, 'Cap a single replay at 500 deliveries.');

    expect(sent.state).toBe('delivered');
    expect(await agents.of(work).heard()).toEqual(['Cap a single replay at 500 deliveries.']);
  });

  test('is queued while a tool call runs', async ({ api, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });

    const sent = await api.say(work.id, 'Cap a single replay at 500 deliveries.');

    expect(sent.state).toBe('queued');
    expect((await api.session(work.id)).queued).toMatchObject([
      { id: sent.id, text: 'Cap a single replay at 500 deliveries.' },
    ]);
    expect(await agents.of(work).heard()).toEqual([]);
  });

  test('a queued message is read when the tool call finishes, and leaves the queue', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });
    await api.say(work.id, 'Cap a single replay at 500 deliveries.');

    await call.finishes({ result: 'exit 0' });

    const { entries, queued } = await api.session(work.id);
    expect(queued).toEqual([]);
    expect(entries.slice(-2)).toMatchObject([
      { kind: 'tool', state: 'done' },
      { kind: 'message', text: 'Cap a single replay at 500 deliveries.' },
    ]);
  });

  test('queued messages are read in the order they were sent', async ({ api, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });
    await api.say(work.id, 'Cap a single replay at 500 deliveries.');
    await api.say(work.id, 'And answer 422 above that.');

    await call.finishes();

    expect(await agents.of(work).heard()).toEqual([
      'Cap a single replay at 500 deliveries.',
      'And answer 422 above that.',
    ]);
  });

  test('does not move the work', async ({ api, works }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');

    await api.say(work.id, 'Cap a single replay at 500 deliveries.');

    expect(await api.work(work.id)).toMatchObject({ state: 'working', step: 'Write the plan' });
  });
});

test.describe('taking a message back', () => {
  test('a queued message that is taken back is never read', async ({ api, works, agents }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });
    const sent = await api.say(work.id, 'Also add the endpoint filter to the OpenAPI spec.');

    await api.takeBack(work.id, sent);
    await call.finishes();

    expect((await api.session(work.id)).queued).toEqual([]);
    expect(await agents.of(work).heard()).toEqual([]);
  });

  test('a message that was read cannot be taken back', async ({ api, works }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    const sent = await api.say(work.id, 'Cap a single replay at 500 deliveries.');

    await expect(api.takeBack(work.id, sent)).rejects.toMatchObject({
      status: 409,
      code: 'already_delivered',
    });
  });

  test('a message that never was cannot be taken back', async ({ api, works }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');

    await expect(api.takeBack(work.id, { id: 'no-such-message' })).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});

test.describe('a message at a gate', () => {
  test('is read at once, and is a question: the gate stays open', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');

    const sent = await api.say(work.id, 'Why Redis and not an in-memory bucket?');

    expect(sent.state).toBe('delivered');
    expect(await agents.of(work).heard()).toEqual(['Why Redis and not an in-memory bucket?']);
    expect(await api.work(work.id)).toMatchObject({ state: 'waiting', step: 'Approve the plan' });
  });

  test('the agent can answer, and the gate is still the human’s to decide', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Approve the plan');
    await api.say(work.id, 'Why Redis and not an in-memory bucket?');

    await agents.of(work).says('Two API servers would each keep a bucket of their own.');
    await agents.of(work).stops();

    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      step: 'Approve the plan',
      question: null,
    });
    expect((await api.work(work.id)).handoff?.title).toBe('Write the plan: handed over');
  });

  test('the gate can still be approved after the exchange', async ({ api, works, agents }) => {
    const work = await works.addAt('Approve the plan');
    await api.say(work.id, 'Why Redis and not an in-memory bucket?');
    await agents.of(work).says('Two API servers would each keep a bucket of their own.');
    await agents.of(work).stops();

    const approved = await api.approve(work.id);

    expect(approved).toMatchObject({ state: 'working', step: 'Write the tests first' });
  });
});

test.describe('a message the agent cannot read yet', () => {
  test.use({ agentLimit: 1 });

  test('to queued work waits until its agent starts', async ({ api, works, agents }) => {
    const running = await works.add('Rate-limit the events API per API key');
    const queued = await works.add('CSV export for the delivery log');

    const sent = await api.say(queued.id, 'Stream it: the log can be millions of rows.');
    await agents.of(running).handsOver({ title: 'Plan written' });

    expect(sent.state).toBe('queued');
    expect(await api.work(queued.id)).toMatchObject({ state: 'working' });
    expect(await agents.of(queued).heard()).toEqual([
      'Stream it: the log can be millions of rows.',
    ]);
  });

  test('to paused work waits until it is resumed', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await api.pause(work.id);

    const sent = await api.say(work.id, 'Per API key, not per workspace.');
    const whilePaused = await agents.of(work).heard();
    await api.resume(work.id);

    expect(sent.state).toBe('queued');
    expect(whilePaused).toEqual([]);
    expect(await agents.of(work).heard()).toEqual(['Per API key, not per workspace.']);
  });

  test('to failed work waits until it is retried', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).fails('API error 529: overloaded.');

    const sent = await api.say(work.id, 'Try again with the smaller model.');
    await api.retry(work.id);

    expect(sent.state).toBe('queued');
    expect(await agents.of(work).heard()).toEqual(['Try again with the smaller model.']);
  });
});

test.describe('a message with files', () => {
  test('carries them, and they become attachments of the work', async ({ api, works, samples }) => {
    const work = await works.addAt('Write the tests first');
    const sketch = await api.upload(samples.screenshot);

    await api.say(work.id, 'The badge should look like this.', { attachments: [sketch.id] });

    const message = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'message'> => entry.kind === 'message')
      .at(-1);
    expect(message?.attachments).toMatchObject([{ name: 'degraded-badge-sketch.png', by: 'you' }]);
    expect(await api.attachments(work.id)).toMatchObject([
      { name: 'degraded-badge-sketch.png', by: 'you', stage: 'TDD', cycle: 1 },
    ]);
  });
});

test.describe('a message that is refused', () => {
  test('one with no words', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await expect(api.say(work.id, '   ')).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
  });

  test('one to finished work', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await works.finish(work);

    await expect(api.say(work.id, 'One more thing.')).rejects.toMatchObject({
      status: 409,
      code: 'work_done',
    });
  });

  test('one to work that does not exist', async ({ api }) => {
    await expect(api.say('no-such-work', 'Hello?')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});
