import type { LinkKind, LinkSite, Work, WorkLink } from '@t-flow/contract';

/** How many links there is room for on a row, and in the header of the work. Details has them all. */
const SHOWN_FIRST = 3;

const SITE_NAMES: Record<LinkSite, string> = { github: 'GitHub', gitlab: 'GitLab', jira: 'Jira' };

const ICONS = { ticket: 'issue', change: 'pr', page: 'link' } as const satisfies Record<
  LinkKind,
  string
>;

/** A link as every screen draws it. */
export interface DrawnLink {
  href: string;
  icon: (typeof ICONS)[LinkKind];
  /** `#412`, `PR #441`, `MR !34`, `PAY-123`, or what a page is called. */
  name: string;
  /** Where it leads: `Jira`, or the page's host. `null`: its name says so already. */
  place: string | null;
  /** For whoever points at it: `GitLab: https://gitlab.com/...`. */
  hint: string;
}

export function drawnLink({ url, kind, site, name }: WorkLink): DrawnLink {
  const place = site === null ? hostOf(url) : SITE_NAMES[site];
  return {
    href: url,
    icon: ICONS[kind],
    name,
    place: place === name ? null : place,
    hint: site === null ? url : `${place}: ${url}`,
  };
}

/** The host of a page. A browser can make nothing of some that the server takes: those are as written. */
function hostOf(url: string): string {
  if (URL.canParse(url)) return new URL(url).host;
  return url.replace(/^https?:\/\//i, '').replace(/[/?#].*$/, '');
}

/** The links of a piece of work: all of them, or as many as there is room for. */
export class WorkLinks {
  constructor(private readonly links: readonly WorkLink[]) {}

  get all(): DrawnLink[] {
    return this.links.map(drawnLink);
  }

  get first(): DrawnLink[] {
    return this.links.slice(0, SHOWN_FIRST).map(drawnLink);
  }

  /** What stands for the rest: `+2`, which is said as `2 more links`. `null`: there is no more. */
  get more(): { short: string; inWords: string } | null {
    const count = this.links.length - SHOWN_FIRST;
    if (count <= 0) return null;
    return { short: `+${count}`, inWords: `${count} more ${count === 1 ? 'link' : 'links'}` };
  }

  /** The pull and merge requests. */
  get changes(): DrawnLink[] {
    return this.links.filter((link) => link.kind === 'change').map(drawnLink);
  }
}

/** What the link that work came from is called: `#412`. `null`: the human described the work. */
export function startedFrom({ source, links }: Work): string | null {
  return source.kind === 'link' ? (links[0]?.name ?? null) : null;
}

/**
 * What to write beside the title, for the human to know the work by the ticket it came from: `#412`.
 * `null`: it came from none, or the ticket is all the title says until its agent has read it.
 */
export function ticketBeside(work: Work): string | null {
  const from = startedFrom(work);
  return work.links[0]?.site == null || from === work.title ? null : from;
}
