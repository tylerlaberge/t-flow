import { describe, expect, test } from 'vitest';
import { githubIssue, quickFix } from '../../fakes/flows';
import {
  askedOf,
  ISSUE,
  openOver,
  previewOf,
  repository,
  settle,
} from '../../fakes/two-repositories';

const switchyard = repository('switchyard');
const ledger = repository('ledger');
const copy = repository('ledger-2', 'ready', 'quietloop/ledger');

/** The form with the issue in it, opened in `switchyard` unless the address says otherwise. */
async function given(
  known = [switchyard, ledger],
  ofIssue = ['ledger'],
  { address = '/?in=switchyard', answers = {}, flows = undefined as never } = {},
) {
  const asked = [null, ...known.map(({ id }) => id)].map((id) => [
    askedOf(id),
    previewOf(ofIssue, id === null ? null : `tf/12-in-${id}`),
  ]);
  const opened = await openOver(
    address,
    known,
    { ...Object.fromEntries(asked), ...answers },
    flows,
  );
  const { addWork } = opened.stores;
  addWork.open();
  addWork.writeLink(ISSUE);
  await settle();
  const choice = addWork.repositoryChoice;
  return { ...opened, addWork, choice, goesTo: () => choice.repository?.id ?? null };
}

describe('work from a link of a repository on the board', () => {
  test('goes there, on the branch and from the branch that it has there', async () => {
    const { addWork, goesTo } = await given();

    expect(goesTo()).toBe('ledger');
    expect([addWork.branch, addWork.baseBranch]).toEqual(['tf/12-in-ledger', 'main-of-ledger']);
  });

  test('waits for you to say which when you have it twice, and stays in the one you are in', async () => {
    const elsewhere = await given([switchyard, ledger, copy], ['ledger', 'ledger-2']);
    expect(elsewhere.goesTo()).toBeNull();
    expect(elsewhere.choice.note?.text).toBe(
      '#12 is in quietloop/ledger, which is on your board more than once. Pick the one you mean.',
    );

    const address = '/?in=ledger-2';
    const inOne = await given([switchyard, ledger, copy], ['ledger', 'ledger-2'], { address });
    expect([inOne.goesTo(), inOne.choice.note]).toEqual(['ledger-2', null]);
  });

  test('goes to the copy that takes work, when another of it does not', async () => {
    const gone = repository('ledger', 'not-there');
    const { goesTo } = await given([switchyard, gone, copy], ['ledger', 'ledger-2']);

    expect(goesTo()).toBe('ledger-2');
  });

  test('stays there when the server cannot say what its branch would be, and does not start', async () => {
    const refusing = Promise.reject(new TypeError('Failed to fetch'));
    refusing.catch(() => undefined);
    const { addWork, goesTo, services } = await given(undefined, undefined, {
      answers: { [askedOf('ledger')]: refusing },
    });

    expect(goesTo()).toBe('ledger');
    expect([addWork.lookup.problem, addWork.canStart]).toEqual([
      'The server could not be reached.',
      false,
    ]);
    const asked = services.http.read.filter((path) => path.startsWith('/api/link'));
    expect(asked).toEqual([askedOf('switchyard'), askedOf('ledger')]);
  });
});

describe('a repository that comes back while the form is open', () => {
  test('is looked for again: the server knows it by more once it is there', async () => {
    const gone = repository('ledger', 'not-there');
    const { services, choice, goesTo } = await given([switchyard, gone], []);
    expect(choice.note?.remedy?.to).toBe('add');

    services.http.nowAnswers(askedOf(null), previewOf(['ledger']));
    services.http.nowAnswers(askedOf('ledger'), previewOf(['ledger']));
    services.http.nowAnswers(askedOf('switchyard'), previewOf(['ledger']));
    services.events.say({
      id: '9',
      type: 'repositories',
      data: { repositories: [switchyard, ledger] },
    });
    await settle();

    expect([goesTo(), choice.note]).toEqual(['ledger', null]);
  });
});

describe('the models and the branch that the form shows', () => {
  test('are those of where the work goes, though another answer comes later', async () => {
    const answered: Record<string, (answer: unknown) => void> = {};
    const later = (id: string) =>
      new Promise((resolve) => Object.assign(answered, { [id]: resolve }));
    const known = [switchyard, ledger, repository('books')];
    const { addWork, stores } = await given(known, [], {
      answers: {
        '/api/models?in=ledger': later('models of ledger'),
        '/api/models?in=books': later('models of books'),
        '/api/project?in=ledger': later('ledger'),
        '/api/project?in=books': later('books'),
      },
    });
    addWork.pickRepository('ledger');
    addWork.pickRepository('books');

    answered.books?.({ baseBranch: 'main-of-books' });
    answered['models of books']?.({ default: 'model-of-books', models: [] });
    await settle();
    answered.ledger?.({ baseBranch: 'main-of-ledger' });
    answered['models of ledger']?.({ default: 'model-of-ledger', models: [] });
    await settle();

    expect([addWork.baseBranch, stores.models.default]).toEqual([
      'main-of-books',
      'model-of-books',
    ]);
  });
});

describe('the flow that a link was given to', () => {
  const forLinks = { ...quickFix, input: 'link' as const };
  const inWords = { ...githubIssue, default: true, repositories: ['ledger'] };

  test('stays the one that work follows, though another is the default where the issue is', async () => {
    const flows = [inWords, forLinks] as never;
    const { addWork, goesTo } = await given(undefined, undefined, { flows });

    expect([goesTo(), addWork.flowChoice.flow?.id, addWork.input]).toEqual([
      'ledger',
      forLinks.id,
      'link',
    ]);
  });

  test('is what counts: with a flow that takes words, the link says nothing of where work goes', async () => {
    const flows = [forLinks, { ...githubIssue, input: 'description' }] as never;
    const { addWork, goesTo } = await given(undefined, undefined, { flows });

    addWork.flowChoice.pick(githubIssue.id);

    expect([goesTo(), addWork.repositoryChoice.note]).toEqual(['switchyard', null]);
  });
});

describe('the flow of the box that a link is typed in', () => {
  test('counts, though another was picked before, for a repository that the work no longer goes to', async () => {
    const words = { ...githubIssue, input: 'description' as const, repositories: ['switchyard'] };
    const links = { ...quickFix, input: 'link' as const, repositories: ['ledger'] };
    const { stores } = await openOver(
      '/',
      [switchyard, ledger],
      {
        [askedOf('ledger')]: {
          ...previewOf(['switchyard']),
          repository: { name: 'quietloop/switchyard', known: ['switchyard'] },
        },
      },
      [words, links],
    );
    const { addWork } = stores;
    addWork.open();
    addWork.flowChoice.pick(words.id);
    addWork.pickRepository('ledger');
    expect(addWork.input).toBe('link');

    addWork.writeLink(ISSUE);
    await settle();

    expect(addWork.repositoryChoice.note?.text).toBe(
      '#12 is in quietloop/switchyard. The work goes to quietloop/ledger.',
    );
  });
});

describe('a repository that was picked', () => {
  test('is where the work goes, and it is said where the issue is', async () => {
    const { addWork, choice, goesTo } = await given();

    addWork.pickRepository('switchyard');

    expect([goesTo(), choice.note]).toEqual([
      'switchyard',
      {
        text: '#12 is in quietloop/ledger. The work goes to quietloop/switchyard.',
        remedy: null,
      },
    ]);
  });

  test('is not said to be another when it only has the same name under another address', async () => {
    const { addWork, choice } = await given(undefined, []);
    expect(choice.note?.remedy).toEqual({ to: 'add', folder: 'ledger' });

    addWork.pickRepository('ledger');

    expect(choice.note).toBeNull();
  });
});
