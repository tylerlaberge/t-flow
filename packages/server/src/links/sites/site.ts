import type { LinkKind, LinkSite } from '@t-flow/contract';

/** What a link leads to, on a site that T-Flow knows. */
export interface Found {
  /** The plain link to it, whichever part of it the link was to. */
  url: string;
  kind: Exclude<LinkKind, 'page'>;
  /** What people there call it: `#412`, `MR !34`. */
  name: string;
  /** What it is, for an agent to be told: `GitLab merge request`. */
  what: string;
  /** The repository it is in. `null`: the link names none. */
  repository: RepositoryThere | null;
}

/** A repository on a site, as its links name it. */
export interface RepositoryThere {
  /** What it is called there: `acme/platform/switchyard`. */
  name: string;
  /** Where it is cloned from, in one of the ways that a remote may have it. */
  address: string;
}

/**
 * A site that T-Flow knows the links of. It knows them by their address alone, and reads nothing there.
 */
export interface Site {
  id: LinkSite;
  /** What a link of this site leads to. `null`: it is no link of this site, or to nothing it knows. */
  find(address: URL): Found | null;
}
