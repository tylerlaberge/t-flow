import { expect, test } from '../../testers/fixtures.js';

// Only so many agents run at once: the limit of the settings. Work past the limit waits in a
// queue and starts, oldest first, as places come free. An agent holds a place while it works or
// waits for an answer. Work at a gate, paused, failed or done holds none.

test.use({ agentLimit: 2 });

test.describe('work added while every agent is busy', () => {
  test('waits in the queue, on its first step', async ({ works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    const third = await works.add('Endpoint settings: validate the URL');

    expect(third).toMatchObject({
      state: 'queued',
      needsYou: false,
      step: 'Write the plan',
      queuePosition: 1,
    });
    expect((await works.steps(third))['Write the plan']).toBe('queued');
  });

  test('is told nothing until it starts', async ({ works, agents }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    const third = await works.add('Endpoint settings: validate the URL');

    expect(await agents.of(third).told()).toEqual([]);
  });

  test('takes its place behind the work queued before it', async ({ works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    const third = await works.add('Endpoint settings: validate the URL');
    const fourth = await works.add('Bump Node to 22');

    expect([third.queuePosition, fourth.queuePosition]).toEqual([1, 2]);
  });

  test('says on its live line what it waits for', async ({ works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    const third = await works.add('Endpoint settings: validate the URL');

    expect(third.live).toBe('Starts when an agent is free. 2 of 2 are running.');
  });

  test('the project counts the running and the queued', async ({ api, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.add('Endpoint settings: validate the URL');

    expect((await api.project()).agents).toEqual({ limit: 2, running: 2, queued: 1 });
  });
});

test.describe('a place comes free', () => {
  test('when an agent reaches a gate: the first in the queue starts, and is told its step', async ({
    api,
    works,
    agents,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');
    const fourth = await works.add('Bump Node to 22');

    await agents.of(first).handsOver({ title: 'Plan written' });

    expect(await api.work(third.id)).toMatchObject({ state: 'working', queuePosition: null });
    expect(await api.work(fourth.id)).toMatchObject({ state: 'queued', queuePosition: 1 });
    expect(await agents.of(third).lastTold()).toContain('Write the plan');
  });

  test('when an agent is paused', async ({ api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    await api.pause(first.id);

    expect((await api.work(third.id)).state).toBe('working');
  });

  test('when an agent fails', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    await agents.of(first).fails('API error 529: overloaded.');

    expect((await api.work(third.id)).state).toBe('working');
  });

  test('when work is removed', async ({ api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    await api.removeWork(first.id);

    expect((await api.work(third.id)).state).toBe('working');
  });

  test('but not when an agent asks a question: it holds its place while it waits', async ({
    api,
    works,
    agents,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    await agents.of(first).asks('Per API key or per workspace?', ['Per key', 'Per workspace']);

    expect((await api.work(third.id)).state).toBe('queued');
    expect((await api.project()).agents).toEqual({ limit: 2, running: 2, queued: 1 });
  });
});

test.describe('work that needs an agent again', () => {
  test('an approval waits in the queue when no agent is free', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.add('Endpoint settings: validate the URL');
    await agents.of(first).handsOver({ title: 'Plan written' });

    const approved = await api.approve(first.id);

    expect(approved).toMatchObject({
      state: 'queued',
      stage: 'TDD',
      step: 'Write the tests first',
      queuePosition: 1,
    });
  });

  test('and starts its next step when a place comes free', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await works.add('Endpoint settings: validate the URL');
    await agents.of(first).handsOver({ title: 'Plan written' });
    await api.approve(first.id);

    await agents.of(second).handsOver({ title: 'Plan written' });

    expect(await api.work(first.id)).toMatchObject({
      state: 'working',
      step: 'Write the tests first',
    });
    expect(await agents.of(first).lastTold()).toContain('Use the tdd skill, first half.');
  });

  test('a resume waits in the queue the same way', async ({ api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.add('Endpoint settings: validate the URL');
    await api.pause(first.id);

    const resumed = await api.resume(first.id);

    expect(resumed).toMatchObject({ state: 'queued', queuePosition: 1 });
  });

  test('a retry waits in the queue the same way', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.add('Endpoint settings: validate the URL');
    await agents.of(first).fails('API error 529: overloaded.');

    const retried = await api.retry(first.id);

    expect(retried).toMatchObject({ state: 'queued', queuePosition: 1 });
  });
});

test.describe('starting queued work now', () => {
  test('runs it at once, over the limit', async ({ api, works, agents }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    const started = await api.startNow(third.id);

    expect(started).toMatchObject({ state: 'working', queuePosition: null });
    expect((await api.project()).agents).toEqual({ limit: 2, running: 3, queued: 0 });
    expect(await agents.of(third).lastTold()).toContain('Write the plan');
  });

  test('moves the work behind it up the queue', async ({ api, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');
    const fourth = await works.add('Bump Node to 22');

    await api.startNow(third.id);

    expect((await api.work(fourth.id)).queuePosition).toBe(1);
  });

  test('while over the limit, a freed place is not given away', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');
    const fourth = await works.add('Bump Node to 22');
    await api.startNow(third.id);

    await agents.of(first).handsOver({ title: 'Plan written' });

    expect((await api.work(fourth.id)).state).toBe('queued');
    expect((await api.project()).agents).toEqual({ limit: 2, running: 2, queued: 1 });
  });

  test('is refused for work that is not queued', async ({ api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');

    await expect(api.startNow(first.id)).rejects.toMatchObject({ status: 409, code: 'not_queued' });
  });
});
