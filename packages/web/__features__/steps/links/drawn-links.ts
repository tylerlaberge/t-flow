import type { LinkKind, LinkSite, Work, WorkLink } from '@t-flow/contract';
import {
  type DrawnLink,
  drawnLink,
  startedFrom,
  ticketBeside,
  WorkLinks,
} from '../../../src/stores/links/work-links';
import { workAt } from '../../fakes/works';

const KINDS: readonly LinkKind[] = ['ticket', 'change', 'page'];
const SITES: readonly LinkSite[] = ['github', 'gitlab', 'jira'];

/** The links that a scenario names, as the server has them. */
const KNOWN: readonly WorkLink[] = [
  {
    name: 'PAY-123',
    kind: 'ticket',
    site: 'jira',
    url: 'https://acme.atlassian.net/browse/PAY-123',
  },
  { name: 'linear.app', kind: 'page', site: null, url: 'https://linear.app/acme/issue/ENG-42' },
];

/** `PAY-123`, `linear.app`, or a pull request on GitHub: `PR #1`. */
function linkCalled(name: string): WorkLink {
  const known = KNOWN.find((link) => link.name === name);
  if (known) return known;
  const [, number] = /^PR #(\d+)$/.exec(name) ?? [];
  if (number === undefined) throw new Error(`No link here is called "${name}".`);
  const url = `https://github.com/quietloop/switchyard/pull/${number}`;
  return { name, kind: 'change', site: 'github', url };
}

const namesOf = (links: readonly DrawnLink[]) => links.map(({ name }) => name).join(', ');

/** A link or a piece of work with links, and how the app draws them, with no server and no page. */
export class DrawnLinks {
  private link: DrawnLink | null = null;
  private work: Work | null = null;

  /** Draws one link. `site` is empty for none that T-Flow knows. */
  draw(name: string, url: string, kindWord: string, siteWord: string): void {
    const kind = KINDS.find((one) => one === kindWord);
    const site = SITES.find((one) => one === siteWord) ?? null;
    if (kind === undefined || (site === null && siteWord !== '')) {
      throw new Error(`T-Flow has no "${kindWord}" on "${siteWord}".`);
    }
    this.link = drawnLink({ name, url, kind, site });
  }

  get drawn(): DrawnLink {
    if (this.link === null) throw new Error('No step before this one draws a link.');
    return this.link;
  }

  /** Work with links, by their names: `PAY-123, PR #1`. */
  has(names: string): void {
    this.work = { ...workAt({ at: 'Implement' }), links: names.split(', ').map(linkCalled) };
  }

  /** Work that came from a link, or from a description, and that has another link since. */
  cameFrom(title: string, source: string, handedOver: string): void {
    const described = workAt({ title, at: 'Approve the plan', state: 'waiting' });
    const later = linkCalled(handedOver);
    if (source === 'a description') {
      this.work = { ...described, links: [later] };
      return;
    }
    const first = linkCalled(source);
    this.work = {
      ...described,
      source: { kind: 'link', url: first.url },
      links: [first, later],
    };
  }

  get firstLinks(): string {
    return namesOf(this.links.first);
  }

  get allLinks(): string {
    return namesOf(this.links.all);
  }

  get changes(): string {
    return namesOf(this.links.changes);
  }

  /** What stands for the links there is no room for. `null`: there are none. */
  get more(): { short: string; inWords: string } | null {
    return this.links.more;
  }

  get besideTheTitle(): string | null {
    return ticketBeside(this.known);
  }

  get startedFrom(): string | null {
    return startedFrom(this.known);
  }

  private get links(): WorkLinks {
    return new WorkLinks(this.known.links);
  }

  private get known(): Work {
    if (this.work === null) throw new Error('No step before this one speaks of work with links.');
    return this.work;
  }
}
