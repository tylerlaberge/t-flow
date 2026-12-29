import type { Site } from './site.js';

/** Jira may be at the top of its host, or in one folder there: `https://acme.dev/jira/browse/PAY-123`. */
const TICKET = /^((?:\/[^/]+)?)\/browse\/([A-Z][A-Z0-9_]+-\d+)\/?$/;
const KEY = /^[A-Z][A-Z0-9_]+-\d+$/;
const AT_ATLASSIAN = /\.atlassian\.net$/;
/** The pages with a board on them that a Jira of one's own has, at the top of its host or in its folder. */
const PAGE_OF_ITS_OWN = /^((?:\/[^/]+)?)\/(?:secure|projects)\//;

/**
 * Jira, at Atlassian or at an address of one's own: a ticket on a page of its own, or one that is open
 * on a board (`?selectedIssue=PAY-123`). Where the board does not say in which folder that Jira is, the
 * page of the ticket is not guessed at.
 */
export const jira: Site = {
  id: 'jira',
  find(address) {
    const [, folder, key] = TICKET.exec(address.pathname) ?? [];
    if (key !== undefined) return ticket(`${address.origin}${folder}`, key);
    const selected = address.searchParams.get('selectedIssue');
    if (selected === null || !KEY.test(selected)) return null;
    if (AT_ATLASSIAN.test(address.hostname)) return ticket(address.origin, selected);
    const [, its] = PAGE_OF_ITS_OWN.exec(address.pathname) ?? [];
    return its === undefined ? null : ticket(`${address.origin}${its}`, selected);
  },
};

const ticket = (jiraAt: string, key: string) =>
  ({
    url: `${jiraAt}/browse/${key}`,
    kind: 'ticket',
    name: key,
    what: 'Jira ticket',
    repository: null,
  }) as const;
