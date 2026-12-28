import type { EntryOf } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// An agent can stop to ask the human: a question with answers to pick from, a permission for
// something it is not allowed to do unasked, or simply by ending its turn before its step is
// done. Each puts the work in the human's hands until it is answered.

const QUESTION = 'KMS key IDs are written to the debug log. Fix that here, or as a follow-up?';
const OPTIONS = ['Fix it here', 'File a follow-up issue', 'Leave it as it is'];

test.describe('a question from the agent', () => {
  test('puts the work in the human’s hands', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).asks(QUESTION, OPTIONS, 'The fix is one line in the shared logger.');

    expect(await api.work(work.id)).toMatchObject({
      state: 'asking',
      needsYou: true,
      step: 'Implement',
      live: QUESTION,
      question: {
        kind: 'question',
        question: QUESTION,
        detail: 'The fix is one line in the shared logger.',
        options: OPTIONS.map((label) => ({ label })),
      },
    });
  });

  test('marks its step as asking', async ({ works, agents }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).asks(QUESTION, OPTIONS);

    expect((await works.steps(work)).Implement).toBe('asking');
  });

  test('picking an answer sets the agent to work again', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    const answered = await api.answer(work.id, { option: 'File a follow-up issue' });

    expect(answered).toMatchObject({
      state: 'working',
      needsYou: false,
      step: 'Implement',
      question: null,
    });
  });

  test('the human can answer in their own words', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    await api.answer(work.id, { text: 'Fix it here, but in its own commit.' });

    const asked = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'question'> => entry.kind === 'question')
      .at(-1);
    expect(asked?.answer).toBe('Fix it here, but in its own commit.');
  });

  test('the question and its answer stay in the transcript', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);
    const open = (await api.session(work.id)).entries.at(-1);

    await api.answer(work.id, { option: 'Fix it here' });

    const answered = (await api.session(work.id)).entries.find((entry) => entry.id === open?.id);
    expect(open).toMatchObject({
      kind: 'question',
      question: { question: QUESTION },
      answer: null,
    });
    expect(answered).toMatchObject({ kind: 'question', answer: 'Fix it here' });
  });

  test('a message sent while the agent asks is the answer', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    const sent = await api.say(work.id, 'Follow-up. It touches billing and audit too.');

    expect(sent.state).toBe('delivered');
    expect(await api.work(work.id)).toMatchObject({ state: 'working', question: null });
  });
});

test.describe('an answer that is refused', () => {
  test('one that is none of the options', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    await expect(api.answer(work.id, { option: 'Something else' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
    expect((await api.work(work.id)).state).toBe('asking');
  });

  test('one with no words', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    await expect(api.answer(work.id, { text: '  ' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
  });

  test('one when nothing was asked', async ({ api, works }) => {
    const work = await works.addAt('Implement');

    await expect(api.answer(work.id, { text: 'Yes.' })).rejects.toMatchObject({
      status: 409,
      code: 'no_question',
    });
  });

  test('a second answer to the same question', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);
    await api.answer(work.id, { option: 'Fix it here' });

    await expect(api.answer(work.id, { option: 'Leave it as it is' })).rejects.toMatchObject({
      status: 409,
      code: 'no_question',
    });
  });
});

test.describe('a permission', () => {
  const PR = {
    tool: 'Bash',
    title: 'gh pr create --draft --title "Retry deliveries with backoff"',
  };
  const CHOICES = ['Allow once', 'Always allow gh pr create', 'Deny'];

  test('is asked like a question, naming what the agent wants to run', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Write the tests first');

    await agents.of(work).asksPermission(PR, CHOICES);

    expect(await api.work(work.id)).toMatchObject({
      state: 'asking',
      needsYou: true,
      question: {
        kind: 'permission',
        question: 'Bash gh pr create --draft --title "Retry deliveries with backoff"',
        options: CHOICES.map((label) => ({ label })),
      },
    });
  });

  test('carries the whole call, and still does after a restart', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const call = {
      removes: null,
      adds: { text: 'on: push\n', more: 0 },
      rest: null,
      reason: 'It is a sensitive file.',
      blockedPath: null,
    };
    const work = await works.addAt('Write the tests first');
    await agents.of(work).act({ act: 'ask-permission', tool: 'Write', title: 'ci.yml', call });

    await server.crashAndRestart();

    const asked = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'question'> => entry.kind === 'question')
      .at(-1);
    expect(await api.work(work.id)).toMatchObject({
      live: 'Write ci.yml',
      question: { question: 'Write ci.yml', call },
    });
    expect(asked).toMatchObject({ question: { call } });
  });

  test('an answer is recorded, and the agent goes on', async ({ api, works, agents }) => {
    const work = await works.addAt('Write the tests first');
    await agents.of(work).asksPermission(PR, CHOICES);

    const answered = await api.answer(work.id, { option: 'Allow once' });

    const asked = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'question'> => entry.kind === 'question')
      .at(-1);
    expect(answered.state).toBe('working');
    expect(asked).toMatchObject({ question: { kind: 'permission' }, answer: 'Allow once' });
  });

  test('can be denied with what to do instead', async ({ api, works, agents }) => {
    const work = await works.addAt('Write the tests first');
    await agents.of(work).asksPermission(PR, CHOICES);

    const answered = await api.answer(work.id, { text: 'No. Push the branch and I will open it.' });

    expect(answered.state).toBe('working');
  });
});

test.describe('an agent that stops before its step is done', () => {
  test('is waiting for a reply, with the last thing it said', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    const agent = agents.of(work);

    await agent.says(
      'The replay endpoint needs a decision: one request per letter, or one for all?',
    );
    await agent.stops();

    expect(await api.work(work.id)).toMatchObject({
      state: 'asking',
      needsYou: true,
      step: 'Implement',
      question: {
        kind: 'reply',
        question: 'The replay endpoint needs a decision: one request per letter, or one for all?',
        options: [],
      },
    });
  });

  test('a reply sets it to work again on the same step', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).says('One request per letter, or one for all?');
    await agents.of(work).stops();

    await api.say(work.id, 'One for all.');

    expect(await api.work(work.id)).toMatchObject({ state: 'working', step: 'Implement' });
    expect(await agents.of(work).heard()).toEqual(['One for all.']);
  });

  test('can hand over once it has its reply', async ({ api, works, agents }) => {
    const work = await works.addAt('Write the plan');
    await agents.of(work).says('Per API key or per workspace?');
    await agents.of(work).stops();
    await api.say(work.id, 'Per API key.');

    await agents.of(work).handsOver({ title: 'Plan: a bucket per API key' });

    expect(await api.work(work.id)).toMatchObject({ state: 'waiting', step: 'Approve the plan' });
  });
});

test.describe('an agent that goes on by itself after it stopped', () => {
  test('is at work again, and needs no reply', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).says('The checks run. I wait for them to end.');
    await agents.of(work).stops();

    await agents.of(work).goesOn();

    expect(await api.work(work.id)).toMatchObject({
      state: 'working',
      needsYou: false,
      step: 'Implement',
      question: null,
    });
  });

  test('can hand its step over', async ({ api, works, agents }) => {
    const work = await works.addAt('Write the plan');
    await agents.of(work).stops();
    await agents.of(work).goesOn();

    await agents.of(work).handsOver({ title: 'Plan: a bucket per API key' });

    expect(await api.work(work.id)).toMatchObject({ state: 'waiting', step: 'Approve the plan' });
  });

  test('leaves a question open that it had asked', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    await agents.of(work).goesOn();

    expect(await api.work(work.id)).toMatchObject({
      state: 'asking',
      question: { kind: 'question', question: QUESTION },
    });
  });

  test('stays paused when it was paused', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).stops();
    await api.pause(work.id);

    await agents.of(work).goesOn();

    expect(await api.work(work.id)).toMatchObject({ state: 'paused' });
  });
});

test.describe('what an agent cannot do while it waits for an answer', () => {
  test('go on working', async ({ works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks(QUESTION, OPTIONS);

    const working = agents.of(work).says('I will fix it here.');

    await expect(working).rejects.toMatchObject({ status: 409, code: 'not_working' });
  });
});
