import type { LinkSite, WorkLink } from '@t-flow/contract';
import { Refusal } from '../errors/refusal.js';
import { inOneLine } from '../text/in-one-line.js';
import { MOST_OF_A_TITLE } from '../work/work-title.js';
import { SITES } from './sites/index.js';
import type { Found, RepositoryThere } from './sites/site.js';

/** An address of the web, in one word: no space, and no character that has no look of its own. */
export const WEB_ADDRESS = /^https?:\/\/[^\s\p{C}]+$/iu;
/** What may be secret in a link: a name and a password before its host, and all that follows its path. */
const BEFORE_ITS_HOST = /^https?:\/\/(?:[^/?#\\]*@)?/i;
const AFTER_ITS_PATH = /\/?(?:[?#].*)?$/;
const MOST_OF_A_LABEL = 60;
/** What a link leads to when its address does not say, for an agent to be told. */
export const ANY_PAGE = 'what this link leads to';

/**
 * A link that somebody gave: the human, to start work from, or an agent, with what it hands over. What
 * it leads to is told from its address alone. T-Flow does not follow it.
 */
export class GivenLink {
  private constructor(
    private readonly given: string,
    private readonly address: URL,
    /** What it leads to on a site that T-Flow knows. `null`: any page. */
    private readonly known: (Found & { site: LinkSite }) | null,
  ) {}

  /** Reads a link, or refuses what is none. */
  static read(text: string): GivenLink {
    const link = GivenLink.in(text);
    if (link === null) throw new Refusal('invalid_input', 'Give a link that begins with https://.');
    return link;
  }

  /** The link that a text is. `null`: it is none, or not one to a web page. */
  static in(text: string): GivenLink | null {
    const given = text.trim();
    if (!WEB_ADDRESS.test(given) || !URL.canParse(given)) return null;
    const address = new URL(given);
    for (const site of SITES) {
      const found = site.find(address);
      if (found) return new GivenLink(given, address, { ...found, site: site.id });
    }
    return new GivenLink(given, address, null);
  }

  /** The link as work has it. `label`: what to call a page, whose address does not say. */
  link(label = ''): WorkLink {
    if (this.known) {
      const { url, kind, site, name } = this.known;
      return { url, kind, site, name };
    }
    const name = inOneLine(label, MOST_OF_A_LABEL) || this.address.host;
    return { url: this.given, kind: 'page', site: null, name };
  }

  /**
   * What work that starts from it is called, until its agent has read it: `PAY-123`. Its branch is
   * named for this too, and is pushed, so nothing is in it that may be secret.
   */
  get title(): string {
    if (this.known) return this.known.name;
    const place = this.given.replace(BEFORE_ITS_HOST, '').replace(AFTER_ITS_PATH, '');
    return inOneLine(place, MOST_OF_A_TITLE);
  }

  /** The repository it is an issue or a request of. `null`: its address names none. */
  get repository(): RepositoryThere | null {
    return this.known?.repository ?? null;
  }

  /** What it leads to, for an agent to be told: `this Jira ticket`. */
  get inWords(): string {
    return this.known ? `this ${this.known.what}` : ANY_PAGE;
  }
}
