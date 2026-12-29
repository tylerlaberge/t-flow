import type { Site } from './site.js';

const ISSUE_OR_REQUEST = /^\/.+\/-\/(issues|work_items|merge_requests)\/(\d+)(?=\/|$)/;

/**
 * GitLab, at gitlab.com or at an address of one's own: it is told by the `/-/` that GitLab puts before
 * its own pages, as in `https://git.acme.dev/platform/switchyard/-/merge_requests/34`.
 */
export const gitlab: Site = {
  id: 'gitlab',
  find(address) {
    const [path, page, number] = ISSUE_OR_REQUEST.exec(address.pathname) ?? [];
    if (number === undefined) return null;
    const url = `${address.origin}${path}`;
    return page === 'merge_requests'
      ? { url, kind: 'change', name: `MR !${number}`, what: 'GitLab merge request' }
      : { url, kind: 'ticket', name: `#${number}`, what: 'GitLab issue' };
  },
};
