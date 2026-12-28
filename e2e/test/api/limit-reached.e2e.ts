import type { ReachedLimit } from '../../testers/agent/puppet-agent.js';
import type { EntryOf, Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// Every agent counts against the limits of the human's Claude plan. Once one is reached, Claude
// refuses them all until it resets. That is no failure: the agents wait and then go on by
// themselves, and nothing else is started only to be refused too.

test.use({ agentLimit: 2 });

const inSeconds = (seconds: number): string => new Date(Date.now() + seconds * 1000).toISOString();

/** A limit that does not reset while a test runs. */
const reached = (which: ReachedLimit['which'] = '5-hour'): ReachedLimit => ({
  which,
  resetsAt: inSeconds(3 * 60 * 60),
});

/** A limit that resets while the test looks on. */
const reachedForAMoment = (): ReachedLimit => ({ which: '5-hour', resetsAt: inSeconds(2) });

const WAITS = 'Waits for your 5-hour Claude limit to reset.';
const STARTS_LATER = 'Starts when your 5-hour Claude limit resets.';

test.describe('an agent that reaches a limit of the Claude plan', () => {
  test('waits for the limit to reset: its work has not failed, and needs nothing of the human', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');

    await agents.of(work).reachesLimit(reached());

    expect(await api.work(work.id)).toMatchObject({
      state: 'working',
      step: 'Implement',
      needsYou: false,
      failure: null,
      live: WAITS,
    });
  });

  test('says so when it is the weekly limit', async ({ api, works, agents }) => {
    const work = await works.add();

    await agents.of(work).reachesLimit(reached('weekly'));

    expect((await api.work(work.id)).live).toBe('Waits for your weekly Claude limit to reset.');
  });

  test('says when it tries again, if Claude did not say when the limit resets', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add();

    await agents.of(work).reachesLimit(null);

    expect((await api.work(work.id)).live).toBe(
      'Waits for your Claude limit to reset. Tries again every 15 minutes.',
    );
  });

  test('goes on by itself once the limit has reset, and is told why it had stopped', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    const toldBefore = await agents.of(work).told();

    await agents.of(work).reachesLimit(reachedForAMoment());

    await expect.poll(() => agents.of(work).told()).toHaveLength(toldBefore.length + 1);
    expect(await agents.of(work).lastTold()).toContain('Claude limit');
    expect(await agents.of(work).lastTold()).toContain('Implement');
    expect(await api.work(work.id)).toMatchObject({ state: 'working', step: 'Implement' });
    expect((await api.work(work.id)).live).not.toBe(WAITS);
  });

  test('has both moments marked in its transcript', async ({ api, works, agents }) => {
    const work = await works.addAt('Implement');
    const markers = async () =>
      (await api.session(work.id)).entries
        .filter((entry): entry is EntryOf<'marker'> => entry.kind === 'marker')
        .map((entry) => entry.marker);

    await agents.of(work).reachesLimit(reachedForAMoment());

    expect((await markers()).at(-1)).toBe('limit-reached');
    await expect.poll(async () => (await markers()).at(-1)).toBe('limit-reset');
  });

  test('stays paused if the human paused it meanwhile', async ({ api, works, agents }) => {
    const paused = await works.add('Rate-limit the events API per API key');
    const other = await works.add('CSV export for the delivery log');
    const limit = reachedForAMoment();
    await agents.of(paused).reachesLimit(limit);
    await agents.of(other).reachesLimit(limit);

    await api.pause(paused.id);

    await expect.poll(async () => (await api.work(other.id)).live).not.toBe(WAITS);
    expect((await api.work(paused.id)).state).toBe('paused');
  });
});

test.describe('while a limit is reached', () => {
  test('the agents that wait keep their places, and the queue stands still', async ({
    api,
    works,
    agents,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    await agents.of(first).reachesLimit(reached());
    await agents.of(second).reachesLimit(reached());

    expect((await api.project()).agents).toEqual({ limit: 2, running: 2, queued: 1 });
    expect(await api.work(third.id)).toMatchObject({
      state: 'queued',
      queuePosition: 1,
      live: STARTS_LATER,
    });
    expect(await agents.of(third).told()).toEqual([]);
  });

  test('new work waits too, though a place is free', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await agents.of(first).reachesLimit(reached());

    const second = await works.add('CSV export for the delivery log');

    expect(second).toMatchObject({ state: 'queued', live: STARTS_LATER });
    expect((await api.project()).agents).toEqual({ limit: 2, running: 1, queued: 1 });
  });

  test('approved work waits too, on its next step', async ({ api, works, agents }) => {
    const atItsGate = await works.addAt('Approve the plan');
    const other = await works.add('CSV export for the delivery log');
    await agents.of(other).reachesLimit(reached());

    const approved = await api.approve(atItsGate.id);

    expect(approved).toMatchObject({
      state: 'queued',
      step: 'Write the tests first',
      live: STARTS_LATER,
    });
  });

  test('a place that comes free is not given away', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');
    await agents.of(first).reachesLimit(reached());

    await agents.of(second).handsOver({ title: 'Plan written' });

    expect((await api.work(second.id)).state).toBe('waiting');
    expect((await api.work(third.id)).state).toBe('queued');
  });
});

test.describe('once the limit has reset', () => {
  test('every agent that waited goes on, before queued work starts', async ({
    api,
    works,
    agents,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');
    const limit = reachedForAMoment();
    await agents.of(first).reachesLimit(limit);
    await agents.of(second).reachesLimit(limit);

    await expect.poll(async () => (await api.work(first.id)).live).not.toBe(WAITS);
    await expect.poll(async () => (await api.work(second.id)).live).not.toBe(WAITS);

    expect(await api.work(third.id)).toMatchObject({
      state: 'queued',
      live: 'Starts when an agent is free. 2 of 2 are running.',
    });
  });

  test('queued work starts by itself where a place is free', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await agents.of(first).reachesLimit(reachedForAMoment());
    const second = await works.add('CSV export for the delivery log');
    expect(second.state).toBe('queued');

    await expect.poll(async () => (await api.work(second.id)).state).toBe('working');
    expect(await agents.of(second).lastTold()).toContain('Write the plan');
  });
});

test.describe('a human who does not want to wait, having bought more', () => {
  const bothHeldUp = async (
    works: { add(description: string): Promise<Work> },
    reach: (work: Work) => Promise<void>,
  ): Promise<{ first: Work; second: Work }> => {
    const first = await works.add('Rate-limit the events API per API key');
    await reach(first);
    return { first, second: await works.add('CSV export for the delivery log') };
  };

  test('sends an agent a message, and it tries again at once', async ({ api, works, agents }) => {
    const { first } = await bothHeldUp(works, (work) => agents.of(work).reachesLimit(reached()));

    await api.say(first.id, 'I bought more usage. Go on.');

    expect(await agents.of(first).heard()).toEqual(['I bought more usage. Go on.']);
    expect(await api.work(first.id)).toMatchObject({ state: 'working' });
    expect((await api.work(first.id)).live).not.toBe(WAITS);
  });

  test('and when that agent gets through, everything else goes on too', async ({
    api,
    works,
    agents,
  }) => {
    const { first, second } = await bothHeldUp(works, (work) =>
      agents.of(work).reachesLimit(reached()),
    );
    await api.say(first.id, 'I bought more usage. Go on.');

    await agents.of(first).says('Going on with the plan.');

    expect((await api.work(second.id)).state).toBe('working');
  });

  test('when Claude refuses it again, it waits again and nothing else starts', async ({
    api,
    works,
    agents,
  }) => {
    const { first, second } = await bothHeldUp(works, (work) =>
      agents.of(work).reachesLimit(reached()),
    );
    await api.say(first.id, 'Try again.');

    await agents.of(first).reachesLimit(reached());

    expect((await api.work(first.id)).live).toBe(WAITS);
    expect(await api.work(second.id)).toMatchObject({ state: 'queued', live: STARTS_LATER });
  });

  test('or starts queued work now', async ({ api, works, agents }) => {
    const { second } = await bothHeldUp(works, (work) => agents.of(work).reachesLimit(reached()));

    expect(await api.startNow(second.id)).toMatchObject({ state: 'working' });
  });
});

test.describe('when T-Flow is stopped and started again', () => {
  test('before the limit has reset, everything waits as it did', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await agents.of(first).reachesLimit(reached());
    const second = await works.add('CSV export for the delivery log');
    const toldBefore = await agents.of(first).told();

    await server.crashAndRestart();

    expect(await api.work(first.id)).toMatchObject({ state: 'working', live: WAITS });
    expect(await agents.of(first).told()).toEqual(toldBefore);
    expect(await api.work(second.id)).toMatchObject({ state: 'queued', live: STARTS_LATER });
  });

  test('after the limit has reset, everything goes on by itself', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const limit = reachedForAMoment();
    const first = await works.add('Rate-limit the events API per API key');
    await agents.of(first).reachesLimit(limit);
    const second = await works.add('CSV export for the delivery log');
    await server.stop();
    await expect.poll(() => Date.now()).toBeGreaterThan(Date.parse(limit.resetsAt));

    await server.start();

    await expect.poll(async () => (await api.work(first.id)).live).not.toBe(WAITS);
    expect(await api.work(first.id)).toMatchObject({ state: 'working', needsYou: false });
    await expect.poll(async () => (await api.work(second.id)).state).toBe('working');
  });
});
