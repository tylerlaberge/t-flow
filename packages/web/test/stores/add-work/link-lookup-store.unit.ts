import type { LinkPreview } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { LinkLookupStore } from '../../../src/stores/add-work/link-lookup-store';

const TICKET = 'https://acme.atlassian.net/browse/PAY-123';

const preview = (url: string): LinkPreview => ({
  url,
  kind: 'ticket',
  site: 'jira',
  name: url.slice(url.lastIndexOf('/') + 1),
  branch: 'tf/pay',
  repository: null,
});

/** The box with a server that answers when it is told to, and a clock that runs when it is told to. */
function opened() {
  const waiting: (() => void)[] = [];
  const asked: { url: string; answer: (preview: LinkPreview) => void; fail: () => void }[] = [];
  const store = new LinkLookupStore(
    {
      link: (url) =>
        new Promise((resolve, reject) => {
          asked.push({
            url,
            answer: resolve,
            fail: () => reject(new TypeError('Failed to fetch')),
          });
        }),
    },
    {
      after: (_ms, call) => {
        waiting.push(call);
        return () => void waiting.splice(waiting.indexOf(call), 1);
      },
    },
    () => null,
  );
  /** Lets the pause after a key pass. */
  const pause = () => {
    for (const call of waiting.splice(0)) call();
  };
  return { store, asked, pause };
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

describe('the link of new work', () => {
  test('is asked about once the typing pauses, without the space around it', async () => {
    const { store, asked, pause } = opened();
    store.write('https://acme');
    store.write(` ${TICKET} `);
    pause();

    asked[0]?.answer(preview(TICKET));
    await settled();

    expect(asked.map(({ url }) => url)).toEqual([TICKET]);
    expect([store.found?.name, store.found?.place, store.branch]).toEqual([
      'PAY-123',
      'Jira',
      'tf/pay',
    ]);
  });

  test('is what was typed last, though an earlier answer comes after it', async () => {
    const { store, asked, pause } = opened();
    store.write(TICKET);
    pause();
    store.write(`${TICKET}4`);
    pause();

    asked[1]?.answer(preview(`${TICKET}4`));
    asked[0]?.answer(preview(TICKET));
    await settled();

    expect(store.found?.name).toBe('PAY-1234');
  });

  test('is gone as soon as another is typed, and so is what was wrong with it', async () => {
    const { store, asked, pause } = opened();
    store.write(TICKET);
    pause();
    asked[0]?.fail();
    await settled();
    expect(store.problem).toBe('The server could not be reached.');

    store.write('');

    expect([store.problem, store.found, store.branch]).toEqual([null, null, null]);
  });
});
