import type { Work, WorkLink } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import {
  drawnLink,
  startedFrom,
  ticketBeside,
  WorkLinks,
} from '../../../src/stores/links/work-links';
import { workAt } from '../../fakes/works';

const change = (number: number): WorkLink => ({
  url: `https://github.com/quietloop/switchyard/pull/${number}`,
  kind: 'change',
  site: 'github',
  name: `PR #${number}`,
});
const TICKET: WorkLink = {
  url: 'https://acme.atlassian.net/browse/PAY-123',
  kind: 'ticket',
  site: 'jira',
  name: 'PAY-123',
};
const PAGE: WorkLink = {
  url: 'https://linear.app/acme/issue/ENG-42',
  kind: 'page',
  site: null,
  name: 'linear.app',
};

/** Work that came from a link, under a title. */
const workFrom = (link: WorkLink, title: string): Work => ({
  ...workAt({ title, at: 'Approve the plan', state: 'waiting' }),
  source: { kind: 'link', url: link.url },
  links: [link, change(441)],
});

describe('a link of a piece of work', () => {
  test('on a known site says which site it is', () => {
    expect(drawnLink(TICKET)).toEqual({
      href: TICKET.url,
      icon: 'issue',
      name: 'PAY-123',
      place: 'Jira',
      hint: `Jira: ${TICKET.url}`,
    });
  });

  test('to any page says its host, unless that is its name', () => {
    expect(drawnLink(PAGE)).toMatchObject({ icon: 'link', place: null, hint: PAGE.url });
    expect(drawnLink({ ...PAGE, name: 'preview' })).toMatchObject({ place: 'linear.app' });
  });
});

describe('the links of a piece of work', () => {
  test('are the first three, and how many more there are', () => {
    const links = new WorkLinks([TICKET, change(1), change(2), change(3), change(4)]);

    expect(links.first.map(({ name }) => name)).toEqual(['PAY-123', 'PR #1', 'PR #2']);
    expect(links.more).toEqual({ short: '+2', inWords: '2 more links' });
    expect(links.all).toHaveLength(5);
  });

  test('are all there is when there are three', () => {
    expect(new WorkLinks([TICKET, change(1), change(2)]).more).toBeNull();
    expect(new WorkLinks([TICKET, change(1), change(2), PAGE]).more?.inWords).toBe('1 more link');
  });

  test('hold the changes to open at a step such as Merge', () => {
    const links = new WorkLinks([TICKET, change(1), PAGE, change(2)]);

    expect(links.changes.map(({ name }) => name)).toEqual(['PR #1', 'PR #2']);
  });
});

describe('the ticket that stands beside a title', () => {
  test('is the one the work came from, and not what its agent handed over', () => {
    expect(ticketBeside(workFrom(TICKET, 'Refund a payment twice'))).toBe('PAY-123');
    const described = { ...workAt({ at: 'Approve the plan' }), links: [change(441)] };
    expect([ticketBeside(described), startedFrom(described)]).toEqual([null, null]);
  });

  test('is not said twice, while it is all the title says', () => {
    const unread = workFrom(TICKET, 'PAY-123');

    expect([ticketBeside(unread), startedFrom(unread)]).toEqual([null, 'PAY-123']);
  });

  test('is none for work from any other page', () => {
    const work = workFrom(PAGE, 'Fix the login');

    expect([ticketBeside(work), startedFrom(work)]).toEqual([null, 'linear.app']);
  });
});
