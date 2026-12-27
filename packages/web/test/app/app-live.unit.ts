import type { Work } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { AppStores } from '../../src/app/app-stores';
import { type Answers, FakeServices } from '../fakes/services';
import { minutesAgo } from '../fakes/works';
import { World } from '../fakes/world';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Opens the app at an address over a world and lets it load. Nothing is drawn: the stores are asked. */
async function open(address: string, world = new World(), more: Answers = {}) {
  const services = new FakeServices({ ...world.answers, ...more }, address);
  const stores = new AppStores(services);
  stores.mount();
  await settle();
  return { stores, services, world };
}

const titles = (rows: { title: string }[]) => rows.map((row) => row.title);

/** The work as it stands once its agent has handed its step over and a gate is open. */
function handedOver(work: Work, gate: string): Work {
  const steps = work.steps.map((step) =>
    step.step === gate ? { ...step, state: 'waiting' as const, startedAt: minutesAgo(0) } : step,
  );
  return {
    ...work,
    state: 'waiting',
    needsYou: true,
    needsYouSince: minutesAgo(0),
    step: gate,
    steps,
  };
}

describe('as the server says what changed', () => {
  test('a row moves to Needs you when its agent hands over, last in line', async () => {
    const { stores, services, world } = await open('/');

    services.events.say({ id: '1', type: 'work', data: handedOver(world.working, 'Implement') });

    const [needsYou, inFlight] = stores.board.sections;
    expect(titles(needsYou?.rows ?? []).at(-1)).toBe(world.working.title);
    expect(needsYou?.count).toBe('04');
    expect(titles(inFlight?.rows ?? [])).toEqual([world.queued.title]);
    expect(stores.attention.pillWords).toBe('need you');
  });

  test('a notification is raised only while the human is in another window', async () => {
    const { services, world } = await open('/');

    services.events.say({ id: '1', type: 'work', data: handedOver(world.working, 'Implement') });
    services.tab.looking = false;
    services.events.say({ id: '2', type: 'work', data: handedOver(world.queued, 'Make the fix') });

    expect(services.notifier.raised).toEqual([
      { title: 'Make the fix', body: 'Bump Node to 22 · Fix, cycle 1' },
    ]);
  });

  test('work that is removed leaves the board, and its own page says so', async () => {
    const world = new World();
    const { stores, services } = await open(`/work/${world.working.id}`, world);
    expect(stores.openWork?.isMissing).toBe(false);

    services.events.say({ id: '1', type: 'removed', data: { id: world.working.id } });

    expect(stores.openWork?.isMissing).toBe(true);
    expect(stores.works.all).not.toContain(world.working);
  });

  test('a line written to the open session joins its transcript, and a call is rewritten in place', async () => {
    const world = new World();
    const { stores, services } = await open(`/work/${world.working.id}`, world);
    const running = world.session.entries.at(-1);
    if (running?.kind !== 'tool') throw new Error('The world ends its session on a running call.');

    services.events.say({
      id: '1',
      type: 'session',
      data: {
        work: world.working.id,
        entry: { ...running, state: 'done', result: 'exit 0 · 11 passed' },
      },
    });

    const calls = stores.openWork?.session.lines.filter((line) => line.kind === 'tool');
    expect(calls).toHaveLength(2);
    expect(calls?.at(-1)).toMatchObject({ result: 'exit 0 · 11 passed' });
    expect(stores.openWork?.session.queuedGoesIn).toBe('goes in when the agent next reads');
  });
});

describe('an action of a store', () => {
  test('still acts on its store when it is handed to a button as it is', async () => {
    const { stores } = await open('/');
    const { toggleDone } = stores.board;
    const { toggleList } = stores.attention;

    toggleDone();
    toggleList();

    expect(stores.board.doneIsOpen).toBe(true);
    expect(stores.attention.listIsOpen).toBe(true);
  });
});

describe('when the link to the server is lost', () => {
  test('nothing can be acted on, and everything is read again once it is back', async () => {
    const world = new World();
    const { stores, services } = await open(`/work/${world.atGate.id}`, world);
    expect(stores.openWork?.gate.canAct).toBe(true);

    services.events.drop();
    expect(stores.link.word).toBe('LINK LOST');
    expect(stores.openWork?.gate.canAct).toBe(false);
    expect(stores.openWork?.composer.isDisabled).toBe(true);
    const readBefore = services.http.read.length;

    stores.link.retryNow();
    await settle();

    expect(stores.link.word).toBe('LINKED');
    expect(stores.openWork?.gate.canAct).toBe(true);
    expect(services.http.read.slice(readBefore)).toEqual(
      expect.arrayContaining(['/api/project', '/api/work', `/api/work/${world.atGate.id}/session`]),
    );
  });
});

describe('the Restored banner, once it is dismissed', () => {
  async function openAndDismiss() {
    const world = new World();
    world.project.restored = { resumed: 1, waitingOnYou: 0, gatesOpen: 0 };
    const opened = await open('/', world);
    expect(opened.stores.shell.restored).not.toBeNull();
    opened.stores.shell.dismissRestored();
    return opened;
  }

  test('stays away when the link was lost and the server is still the same', async () => {
    const { stores, services } = await openAndDismiss();

    services.events.drop();
    stores.link.retryNow();
    await settle();

    expect(stores.link.word).toBe('LINKED');
    expect(stores.shell.restored).toBeNull();
  });

  test('is back when another server has taken the work over', async () => {
    const { stores, services, world } = await openAndDismiss();

    services.events.drop();
    world.project.startedAt = minutesAgo(0);
    stores.link.retryNow();
    await settle();

    expect(stores.shell.restored?.resumed?.lead).toBe('1 agent resumed');
  });
});

describe('deciding at a gate', () => {
  test('approving says what the agent is starting, and offers the next thing waiting', async () => {
    const world = new World();
    const next: Work = {
      ...world.atGate,
      state: 'working',
      needsYou: false,
      needsYouSince: null,
      stage: 'TDD',
      step: 'Write the tests first',
      handoff: null,
    };
    const { stores, services } = await open(`/work/${world.atGate.id}`, world, {
      [`POST /api/work/${world.atGate.id}/approve`]: next,
    });
    const gate = stores.openWork?.gate;

    gate?.writeNote('Good.');
    await gate?.approve();
    services.events.say({ id: '1', type: 'work', data: next });

    expect(services.http.sent.at(-1)).toEqual({
      path: `/api/work/${world.atGate.id}/approve`,
      body: { note: 'Good.' },
    });
    expect(gate?.said).toMatchObject({
      lead: 'Approved.',
      rest: 'The agent is starting TDD · Write the tests first.',
    });
    expect(gate?.next?.todo).toBe('Failed · Write the plan');
    expect(stores.openWork?.pane.tab).toBe('handoff');
    expect(stores.openWork?.pane.handoffView?.kind).toBe('decided');
  });

  test('a request for changes waits for its note, and names where the work goes back to', async () => {
    const world = new World();
    const { stores } = await open(`/work/${world.atGate.id}`, world);
    const gate = stores.openWork?.gate;

    gate?.askForChanges();

    expect(gate?.sendBackLabel).toBe('Send back to Plan');
    expect(gate?.warning).toEqual({ back: 'back to Plan', cycle: 'cycle 2' });
    expect(gate?.canSendBack).toBe(false);
    gate?.writeNote('Use a token bucket.');
    expect(gate?.canSendBack).toBe(true);
  });
});

describe('keys', () => {
  test('G then F goes to Flows, and N opens the thing that has waited longest', async () => {
    const { stores, services, world } = await open('/');

    services.keyboard.press('g');
    services.keyboard.press('f');
    expect(stores.router.route).toEqual({ view: 'flows' });

    services.keyboard.press('n');
    expect(stores.router.route).toEqual({ view: 'work', id: world.failed.id, tab: null });
  });

  test('a number picks a tab of the open work, or an answer when its agent asks', async () => {
    const world = new World();
    const { stores, services } = await open(`/work/${world.working.id}`, world);
    expect(stores.openWork?.pane.tab).toBe('details');

    services.keyboard.press('4');
    expect(stores.openWork?.pane.tab).toBe('history');

    stores.router.go(`/work/${world.asking.id}`);
    services.keyboard.press('2');
    await settle();
    expect(services.http.sent.at(-1)).toEqual({
      path: `/api/work/${world.asking.id}/answer`,
      body: { option: 'File a follow-up issue' },
    });
  });

  test('J and K move along the rows of the board, top to bottom', async () => {
    const { stores, services, world } = await open('/');

    services.keyboard.press('j');
    services.keyboard.press('j');
    services.keyboard.press('k');

    expect(stores.board.cursor).toBe(world.failed.id);
  });
});
