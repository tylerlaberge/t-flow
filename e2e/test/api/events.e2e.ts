import type { Entry, Project, ServerEvent, Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// The app keeps one stream open, `GET /api/events`, and hears of every change as it happens:
// no page polls. A reader that was away asks for what it missed.

const workEvent = (id: string, state?: Work['state']) => (event: ServerEvent) =>
  event.type === 'work' &&
  (event.data as Work).id === id &&
  (state === undefined || (event.data as Work).state === state);

const sessionEvent = (workId: string, kind: Entry['kind']) => (event: ServerEvent) =>
  event.type === 'session' &&
  (event.data as { work: string }).work === workId &&
  (event.data as { entry?: Entry }).entry?.kind === kind;

test.describe('the stream of events', () => {
  test('announces new work, whole', async ({ api, works }) => {
    const events = await api.events();

    const work = await works.add('Rate-limit the events API per API key');

    const announced = await events.next(workEvent(work.id));
    expect(announced.data).toMatchObject({
      id: work.id,
      title: 'Rate-limit the events API per API key',
      state: 'working',
      step: 'Write the plan',
    });
    events.close();
  });

  test('announces each change of state with the work as it now stands', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const events = await api.events();

    await agents.of(work).handsOver({ title: 'Plan written', brief: 'Token bucket in Redis' });

    const announced = await events.next(workEvent(work.id, 'waiting'));
    expect(announced.data).toMatchObject({
      needsYou: true,
      step: 'Approve the plan',
      live: 'Token bucket in Redis',
      handoff: { title: 'Plan written' },
    });
    events.close();
  });

  test('announces each line of a session as it is written', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const events = await api.events();

    await agents.of(work).says('There is no limiter anywhere in the API today.');

    const announced = await events.next(sessionEvent(work.id, 'text'));
    expect(announced.data).toMatchObject({
      work: work.id,
      entry: { kind: 'text', text: 'There is no limiter anywhere in the API today.' },
    });
    events.close();
  });

  test('announces a tool call when it starts, and the same entry again when it finishes', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const events = await api.events();
    const isTool = (state: string) => (event: ServerEvent) =>
      sessionEvent(work.id, 'tool')(event) &&
      (event.data as { entry: { state: string } }).entry.state === state;

    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });
    const started = await events.next(isTool('running'));
    await call.finishes({ result: 'exit 0' });
    const finished = await events.next(isTool('done'));

    expect((finished.data as { entry: Entry }).entry.id).toBe(
      (started.data as { entry: Entry }).entry.id,
    );
    events.close();
  });

  test('announces a queued message, and its reading', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });
    const events = await api.events();

    await api.say(work.id, 'Per API key, not per workspace.');
    const queued = await events.next(
      (event) => event.type === 'session' && 'queued' in (event.data as object),
    );
    await call.finishes();
    const read = await events.next(sessionEvent(work.id, 'message'));

    expect(queued.data).toMatchObject({
      work: work.id,
      queued: [{ text: 'Per API key, not per workspace.' }],
    });
    expect(read.data).toMatchObject({ entry: { text: 'Per API key, not per workspace.' } });
    events.close();
  });

  test('announces removed work', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const events = await api.events();

    await api.removeWork(work.id);

    const announced = await events.next((event) => event.type === 'removed');
    expect(announced.data).toEqual({ id: work.id });
    events.close();
  });

  test('announces the project when its counts change', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const events = await api.events();

    await agents.of(work).handsOver({ title: 'Plan written' });

    const announced = await events.next(
      (event) => event.type === 'project' && (event.data as Project).needsYou === 1,
    );
    expect(announced.data).toMatchObject({
      needsYou: 1,
      agents: { limit: 4, running: 0, queued: 0 },
    });
    events.close();
  });

  test('announces a saved flows file', async ({ api, project }) => {
    const events = await api.events();
    const renamed = (await project.read('.t-flow/flows.yaml')).replace('name: Plan', 'name: Shape');

    await project.writeFlows(renamed);

    const announced = await events.next((event) => event.type === 'flows');
    expect(announced.data).toMatchObject({ file: '.t-flow/flows.yaml', problem: null });
    events.close();
  });
});

test.describe('a reader that was away', () => {
  test('gets what it missed, in order, when it says the last event it saw', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const first = await api.events();
    await agents.of(work).says('One.');
    const lastSeen = await first.next(sessionEvent(work.id, 'text'));
    first.close();

    await agents.of(work).says('Two.');
    await agents.of(work).says('Three.');
    const second = await api.events({ since: lastSeen.id });
    await second.next(
      (event) =>
        sessionEvent(work.id, 'text')(event) &&
        (event.data as { entry: { text: string } }).entry.text === 'Three.',
    );

    const texts = second.events
      .filter(sessionEvent(work.id, 'text'))
      .map((event) => (event.data as { entry: { text: string } }).entry.text);
    expect(texts).toEqual(['Two.', 'Three.']);
    second.close();
  });

  test('gets only what happens from now on when it names no event', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).says('Before.');
    const events = await api.events();

    await agents.of(work).says('After.');
    await events.next(sessionEvent(work.id, 'text'));

    const texts = events.events
      .filter(sessionEvent(work.id, 'text'))
      .map((event) => (event.data as { entry: { text: string } }).entry.text);
    expect(texts).toEqual(['After.']);
    events.close();
  });
});
