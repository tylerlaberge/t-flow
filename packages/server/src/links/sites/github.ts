import type { Site } from './site.js';

const ISSUE_OR_PULL = /^\/([^/]+\/[^/]+)\/(issues|pull)\/(\d+)(?:\/|$)/;

/** GitHub: `https://github.com/quietloop/switchyard/issues/412`, and `/pull/441`. */
export const github: Site = {
  id: 'github',
  find(address) {
    if (address.hostname !== 'github.com') return null;
    const [, name, page, number] = ISSUE_OR_PULL.exec(address.pathname) ?? [];
    if (name === undefined) return null;
    const repository = { name, address: `https://github.com/${name}` };
    const url = `${repository.address}/${page}/${number}`;
    return page === 'issues'
      ? { url, kind: 'ticket', name: `#${number}`, what: 'GitHub issue', repository }
      : { url, kind: 'change', name: `PR #${number}`, what: 'GitHub pull request', repository };
  },
};
