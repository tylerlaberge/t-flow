import { describe, expect, test } from 'vitest';
import type { Answers } from '../../fakes/services';
import { openOver, repository, settle } from '../../fakes/two-repositories';

const switchyard = repository('switchyard');
const ledger = repository('ledger');
const ADDED = 'POST /api/repositories';

const opened = (answers: Answers, known = [switchyard], address = '/') =>
  openOver(address, known, {
    ...answers,
    '/api/project?in=switchyard': {},
    '/api/project?in=ledger': { baseBranch: 'main' },
  });

describe('the folder of a repository to add', () => {
  test('begins next to the repository you are in, or in your home when there is none', async () => {
    const { stores } = await opened({});
    stores.addRepository.open('ledger');
    expect(stores.addRepository.folder).toBe('/code/ledger');

    const none = await opened({}, []);
    none.stores.addRepository.open();
    expect(none.stores.addRepository.folder).toBe('~/');
  });

  test('is sent without the space around it, and not while there is nothing in the box', async () => {
    const { stores, services } = await opened({ [ADDED]: { repository: ledger, told: [] } });
    const { addRepository } = stores;
    addRepository.open();
    addRepository.write('  ');
    addRepository.send();
    addRepository.write(' /code/ledger ');
    addRepository.send();
    await settle();

    expect(services.http.sent).toEqual([
      { path: '/api/repositories', body: { directory: '/code/ledger' } },
    ]);
  });
});

describe('a repository that was added', () => {
  test('leaves the tab in the one it was in, though that was only the only one', async () => {
    const { stores } = await opened({ [ADDED]: { repository: ledger, told: [] } });
    expect(stores.here.repository?.id).toBe('switchyard');

    stores.addRepository.open();
    stores.addRepository.write('/code/ledger');
    stores.addRepository.send();
    await settle();

    expect(stores.repositories.ready.map(({ id }) => id)).toEqual(['switchyard', 'ledger']);
    expect(stores.here.repository?.id).toBe('switchyard');
  });

  test('is told of before anything else, when its board was moved or a file is not read', async () => {
    const line =
      'Moved the board of this repository from .git/t-flow to ~/.t-flow: 3 pieces of work.';
    const { stores } = await opened({ [ADDED]: { repository: ledger, told: [line] } });
    const { addRepository, addWork } = stores;
    addWork.open();
    addRepository.open();
    addRepository.write('/code/ledger');
    addRepository.send();
    await settle();
    expect([addRepository.isOpen, addRepository.told]).toEqual([true, [line]]);
    expect(addWork.repositoryChoice.repository?.id).toBe('switchyard');

    addRepository.close();

    expect(addRepository.isOpen).toBe(false);
    expect(addWork.repositoryChoice.repository?.id).toBe('ledger');
  });

  test('changes nothing in the form when the question was shut meanwhile, and is on the board', async () => {
    let answer: (added: unknown) => void = () => undefined;
    const { stores } = await opened({
      [ADDED]: new Promise((resolve) => {
        answer = resolve;
      }),
    });
    const { addRepository, addWork } = stores;
    addWork.open();
    addRepository.open();
    addRepository.write('/code/ledger');
    addRepository.send();
    addRepository.close();

    answer({ repository: ledger, told: [] });
    await settle();

    expect(stores.repositories.known?.map(({ id }) => id)).toEqual(['switchyard', 'ledger']);
    expect(addWork.repositoryChoice.repository?.id).toBe('switchyard');
    expect(addRepository.isAdding).toBe(false);
  });
});

describe('the keys, while a repository is being added over the form', () => {
  test('are for the question on top', async () => {
    const { stores, services } = await opened({});
    stores.addWork.open();
    stores.addRepository.open();

    services.keyboard.press('Escape');
    expect([stores.addRepository.isOpen, stores.addWork.isOpen]).toEqual([false, true]);

    services.keyboard.press('Escape');
    expect(stores.addWork.isOpen).toBe(false);
  });
});
