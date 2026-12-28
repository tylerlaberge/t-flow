import type { Flow, KnownAs, KnownRepository, RepositoryStanding } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { AppStores } from '../../../src/app/app-stores';
import { githubIssue, quickFix } from '../../fakes/flows';
import { FakeServices } from '../../fakes/services';
import { workAt } from '../../fakes/works';
import { World } from '../../fakes/world';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const repository = (id: string, standing: RepositoryStanding = 'ready'): KnownRepository => ({
  id,
  name: `quietloop/${id}`,
  directory: `/code/${id}`,
  standing,
});

/**
 * The app opened at an address, over these repositories, with work in each of them. `mayBe`: which other
 * one a repository that is not trusted may be, by its id. `flows`: others than there usually are.
 */
async function openAt(
  address: string,
  known: KnownRepository[],
  mayBe: Record<string, KnownAs> = {},
  flows: Flow[] | null = null,
) {
  const world = new World();
  if (flows) world.flows.flows = flows;
  world.repositories.splice(0, world.repositories.length, ...known);
  world.works.splice(
    0,
    world.works.length,
    ...known.map(({ id }) => ({ ...workAt({ title: id, at: 'Implement' }), repository: id })),
  );
  const { project } = world;
  const answers = world.answers;
  for (const { id, name, directory, standing } of known) {
    const isGiven = standing === 'ready';
    const brings = {
      hooks: [],
      mcpServers: [],
      otherSettings: [],
      worktreesOutside: null,
      unreadable: [],
    };
    answers[`/api/project?in=${id}`] = {
      ...project,
      repository: name,
      directory,
      baseBranch: `main-of-${id}`,
      trust: {
        isGiven,
        brings: isGiven ? null : brings,
        ...(mayBe[id] && { knownAs: mayBe[id] }),
      },
    };
    answers[`/api/models?in=${id}`] = world.models;
  }
  if (known.length > 1) {
    answers['/api/project'] = { ...project, repository: null, directory: null, trust: null };
  }
  const services = new FakeServices(answers, address);
  const stores = new AppStores(services);
  stores.mount();
  await settle();
  const say = (repositories: KnownRepository[]) =>
    services.events.say({ id: '9', type: 'repositories', data: { repositories } });
  return { stores, services, say };
}

describe('the repository the app was opened in', () => {
  test('is taken out of the address, and nothing else of that is', async () => {
    const { stores, services } = await openAt('/work/w1?in=ledger&tab=history', [
      repository('switchyard'),
      repository('ledger'),
    ]);

    expect(services.address.read()).toBe('/work/w1?tab=history');
    expect(stores.router.workTab).toBe('history');
    expect(stores.here.repository?.id).toBe('ledger');
    expect(stores.project.project?.baseBranch).toBe('main-of-ledger');
  });

  test('is none when it is one the server does not know, and there are several', async () => {
    const { stores } = await openAt('/?in=deleted', [
      repository('switchyard'),
      repository('ledger'),
    ]);

    expect(stores.here.repository).toBeNull();
    expect(stores.shell.repository).toBeNull();
  });

  test('keeps what was read of it when everybody is told how the board stands', async () => {
    const { stores, services } = await openAt('/?in=ledger', [
      repository('switchyard'),
      repository('ledger'),
    ]);
    const { project } = new World();

    services.events.say({
      id: '1',
      type: 'project',
      data: {
        ...project,
        repository: null,
        directory: null,
        baseBranch: null,
        trust: null,
        needsYou: 7,
      },
    });

    expect(stores.project.project).toMatchObject({
      repository: 'quietloop/ledger',
      baseBranch: 'main-of-ledger',
      needsYou: 7,
    });
  });
});

describe('work of a repository that is not there', () => {
  test('is on hold from when it goes until it is back: no agent works, and nothing can be done', async () => {
    const known = [repository('switchyard'), repository('ledger')];
    const { stores, say } = await openAt('/?in=switchyard', known);
    const titles = () => stores.board.sections.map(({ name, rows }) => [name, rows[0]?.title]);
    expect(titles()).toEqual([['In flight', 'switchyard']]);

    say([repository('switchyard'), repository('ledger', 'not-there')]);

    expect(titles()).toEqual([
      ['In flight', 'switchyard'],
      ['On hold', 'ledger'],
    ]);
    const [held] = stores.board.sections[1]?.rows ?? [];
    expect(held?.live?.text).toBe('Its repository is not at /code/ledger');
    expect(held?.turn.label).toBe('On hold');
    expect(held?.action).toEqual({ kind: 'none' });

    say(known);
    expect(titles()).toEqual([['In flight', 'switchyard']]);
  });

  test('can be taken off the board from its page, and that is all', async () => {
    const { stores } = await openAt('/', [
      repository('switchyard'),
      repository('ledger', 'not-there'),
      repository('theirs', 'not-trusted'),
    ]);
    const canDo = (title: string) => {
      const work = stores.works.all.find((each) => each.title === title);
      stores.router.go(`/work/${work?.id}`);
      return [stores.openWork?.canAct, stores.openWork?.canDiscard];
    };

    expect(canDo('switchyard')).toEqual([true, true]);
    expect(canDo('ledger')).toEqual([false, true]);
    expect(canDo('theirs')).toEqual([false, false]);
  });
});

describe('the question whether to trust', () => {
  test('is left for later and asked again, where there is another repository', async () => {
    const { stores } = await openAt('/?in=theirs', [
      repository('switchyard'),
      repository('theirs', 'not-trusted'),
    ]);
    expect([stores.trust.isAsked, stores.trust.canPutOff]).toEqual([true, true]);

    stores.trust.putOff();
    expect([stores.trust.isAsked, stores.trust.isPutOff]).toEqual([false, true]);

    stores.trust.askAgain();
    expect([stores.trust.isAsked, stores.trust.isPutOff]).toEqual([true, false]);
  });

  test('of a repository elsewhere is answered for that one', async () => {
    const { stores, services, say } = await openAt('/?in=switchyard', [
      repository('switchyard'),
      repository('theirs', 'not-trusted'),
    ]);
    expect(stores.trust.isAsked).toBe(false);

    await stores.trust.ask('theirs');
    expect(stores.trust.repository).toBe('quietloop/theirs');
    await stores.trust.give();
    say([repository('switchyard'), repository('theirs')]);

    expect(services.http.sent).toEqual([{ path: '/api/project/trust?in=theirs', body: undefined }]);
    expect(stores.trust.isAsked).toBe(false);
  });
});

describe('a repository that may be one of the board, come back in a new copy', () => {
  const gone = repository('switchyard', 'not-there');
  const { standing: _standing, ...known } = gone;
  const copy = { ...repository('switchyard-2', 'not-trusted'), name: 'quietloop/switchyard' };
  const open = (unfinished: number) =>
    openAt('/?in=switchyard-2', [gone, repository('ledger'), copy], {
      'switchyard-2': { ...known, unfinished },
    });

  test('is asked about with what waits in the other one', async () => {
    const waiting = [];
    for (const unfinished of [0, 1, 3]) {
      const { trust } = (await open(unfinished)).stores;
      expect(trust.mayBe).toMatchObject({ id: 'switchyard', directory: '/code/switchyard' });
      expect(trust.directory).toBe('/code/switchyard-2');
      waiting.push(trust.unfinishedThere);
    }
    expect(waiting).toEqual([
      'No work is unfinished there.',
      '1 piece of work is unfinished there.',
      '3 pieces of work are unfinished there.',
    ]);
  });

  test('is trusted as one of its own, or as the other one: only that answer names it', async () => {
    const [another, same] = [await open(1), await open(1)];

    await another.stores.trust.give();
    await same.stores.trust.giveAsTheSame();

    const path = '/api/project/trust?in=switchyard-2';
    expect(another.services.http.sent).toEqual([{ path, body: undefined }]);
    expect(same.services.http.sent).toEqual([{ path, body: { as: 'switchyard' } }]);
  });

  test('is the other one from then on, in this tab and after a reload of it', async () => {
    const { stores, services, say } = await open(1);

    say([{ ...repository('switchyard'), directory: copy.directory }, repository('ledger')]);
    await settle();

    expect(stores.here.repository?.id).toBe('switchyard');
    expect(stores.project.project?.baseBranch).toBe('main-of-switchyard');
    expect(services.memory.recall('t-flow.opened-in')).toBe('switchyard');
  });
});

describe('flows that are for some repositories alone', () => {
  const [switchyard, ledger] = [repository('switchyard'), repository('ledger')];
  const ofLedger = { ...githubIssue, default: true, repositories: ['ledger'] };
  const ofSwitchyard = { ...quickFix, repositories: ['quietloop/switchyard'] };
  const forAll = { ...quickFix, id: 'chore', name: 'Chore' };

  test('are offered for work there, the default first or else the first of the file', async () => {
    const all = [ofLedger, ofSwitchyard, forAll];
    const { stores } = await openAt('/?in=switchyard', [switchyard, ledger], {}, all);
    const { addWork } = stores;
    const offered = () =>
      addWork.flowChoice.options.map(({ name, isDefault, isPicked }) => [
        name,
        isDefault,
        isPicked,
      ]);
    addWork.open();
    expect(offered()).toEqual([
      ['Quick fix', true, true],
      ['Chore', false, false],
    ]);
    addWork.flowChoice.pick(ofSwitchyard.id);

    // What was picked is not for this one, and is not sent with work that goes there.
    addWork.pickRepository('ledger');

    expect(offered()).toEqual([
      ['GitHub issue', true, true],
      ['Chore', false, false],
    ]);
    expect(stores.firstRun.flow?.name).toBe('Quick fix');
  });

  test('leave a repository with none: nothing starts there, and it is said why', async () => {
    const { stores } = await openAt('/?in=ledger', [switchyard, ledger], {}, [ofSwitchyard]);
    const { addWork, firstRun } = stores;
    expect(firstRun.lacksFlow).toBe('quietloop/ledger');

    // Work can go to the other one, so the form opens.
    expect(addWork.canOpen).toBe(true);
    addWork.open();
    addWork.writeDescription('Close November');
    expect([addWork.lacksFlow, addWork.canStart, addWork.whenItStarts]).toEqual([
      'quietloop/ledger',
      false,
      '',
    ]);

    addWork.pickRepository('switchyard');
    expect([addWork.lacksFlow, addWork.canStart]).toEqual([null, true]);
  });

  test('keep the form shut where none is for any repository that takes work', async () => {
    const { stores } = await openAt(
      '/?in=switchyard',
      [switchyard, repository('ledger', 'not-there')],
      {},
      [ofLedger],
    );

    expect(stores.addWork.canOpen).toBe(false);
    expect(stores.addWork.comesFirst).toBe('Add a flow first');
  });

  test('are said to be so, with the names that T-Flow knows no repository by', async () => {
    const drawn = async (repositories: string[] | null) => {
      const flow = { ...quickFix, repositories };
      const { stores } = await openAt('/', [switchyard, ledger], {}, [flow]);
      const [card] = stores.flowsView.cards;
      return [card?.drawing.onlyFor, card?.unknown];
    };

    expect(await drawn(null)).toEqual([null, null]);
    expect(await drawn(['Ledger'])).toEqual(['Only for Ledger', null]);
    expect(await drawn(['legder'])).toEqual([
      'Only for legder',
      'T-Flow has not been opened in a repository of this name yet',
    ]);
    expect(await drawn(['ledger', 'books', 'me/tax'])).toEqual([
      'Only for ledger, books and me/tax',
      'T-Flow has not been opened in a repository called books or me/tax yet',
    ]);
  });
});

describe('new work', () => {
  test('goes to the repository it is opened in, or to the one that is picked', async () => {
    const { stores, services } = await openAt('/?in=switchyard', [
      repository('switchyard'),
      repository('ledger'),
      repository('theirs', 'not-trusted'),
    ]);
    const { addWork } = stores;
    addWork.open();
    expect(addWork.repositoryChoice.options.map(({ label }) => label)).toEqual([
      'quietloop/switchyard',
      'quietloop/ledger',
    ]);
    expect(addWork.baseBranch).toBe('main-of-switchyard');

    addWork.pickRepository('ledger');
    addWork.writeDescription('Round half to even');
    await settle();
    expect(addWork.baseBranch).toBe('main-of-ledger');
    await addWork.start();

    expect(services.http.sent.map(({ path }) => path)).toEqual(['/api/work?in=ledger']);
  });

  test('waits for one to be picked where the app was opened in none that takes work', async () => {
    const { stores } = await openAt('/?in=theirs', [
      repository('switchyard'),
      repository('theirs', 'not-trusted'),
    ]);
    stores.addWork.open();
    stores.addWork.writeDescription('Round half to even');

    expect(stores.addWork.repositoryChoice.options[0]?.label).toBe('Pick a repository');
    expect(stores.addWork.canStart).toBe(false);
    stores.addWork.pickRepository('switchyard');
    expect(stores.addWork.canStart).toBe(true);
  });

  test('tells two repositories of the same name apart by their ids', async () => {
    const fork = { ...repository('switchyard-2'), name: 'quietloop/switchyard' };
    const { stores } = await openAt('/', [repository('switchyard'), fork]);

    expect(stores.addWork.repositoryChoice.options.map(({ label }) => label)).toEqual([
      'Pick a repository',
      'quietloop/switchyard · switchyard',
      'quietloop/switchyard · switchyard-2',
    ]);
  });
});
