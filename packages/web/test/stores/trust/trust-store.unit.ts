import { describe, expect, test } from 'vitest';
import { AppStores } from '../../../src/app/app-stores';
import { ApiRefusal } from '../../../src/services/api/api-refusal';
import { FakeServices } from '../../fakes/services';
import { World } from '../../fakes/world';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The app, open on a repository that brings this and that nobody has trusted yet. */
async function openUntrusted(unreadable: { file: string; why: string }[] = []) {
  const world = new World();
  world.project.trust = {
    isGiven: false,
    brings: { hooks: [], mcpServers: [], otherSettings: [], worktreesOutside: null, unreadable },
  };
  const services = new FakeServices(world.answers);
  const stores = new AppStores(services);
  stores.mount();
  await settle();
  return { world, services, stores };
}

describe('while the app asks whether to trust the repository', () => {
  test('no key does anything, and nothing can be put away', async () => {
    const { stores, services } = await openUntrusted();

    for (const key of ['a', '?', 'n', 'g', 'Escape']) {
      expect(services.keyboard.press(key)).toBe(false);
    }

    expect(stores.addWork.isOpen).toBe(false);
    expect(stores.shell.keysAreOpen).toBe(false);
    expect(stores.trust.isAsked).toBe(true);
  });

  test('it is not said to bring nothing when one of its files could not be read', async () => {
    const readable = await openUntrusted();
    const unreadable = await openUntrusted([{ file: '.mcp.json', why: 'it is not valid JSON' }]);

    expect(readable.stores.trust.bringsNoCommands).toBe(true);
    expect(unreadable.stores.trust.bringsNoCommands).toBe(false);
  });

  test('it cannot be answered while no server is there to hear it', async () => {
    const { stores, services } = await openUntrusted();
    expect(stores.trust.canGive).toBe(true);

    services.events.drop();
    await stores.trust.give();

    expect(stores.trust.canGive).toBe(false);
    expect(services.http.sent).toEqual([]);
  });
});

describe('the answer', () => {
  test('goes to the server, and the question goes when the server says it is trusted', async () => {
    const { world, stores, services } = await openUntrusted();

    await stores.trust.give();
    expect(services.http.sent).toEqual([{ path: '/api/project/trust', body: undefined }]);
    expect(stores.trust.isAsked).toBe(true);
    const project = { ...world.project, trust: { isGiven: true, brings: null } };
    services.events.say({ id: '1', type: 'project', data: project });

    expect(stores.trust.isAsked).toBe(false);
  });

  test('that is refused leaves the question, with why', async () => {
    const { stores, services } = await openUntrusted();
    services.api.trust = async () => {
      throw new ApiRefusal(500, 'internal_error', 'T-Flow failed to do this.');
    };

    await stores.trust.give();

    expect(stores.trust.refusal).toBe('T-Flow failed to do this.');
    expect(stores.trust.canGive).toBe(true);
  });
});
