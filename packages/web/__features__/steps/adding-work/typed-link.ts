import type { LinkPreview } from '@t-flow/contract';
import { LinkLookupStore } from '../../../src/stores/add-work/link-lookup-store';

/** A question to the server about a link, which waits for an answer. */
interface Asked {
  url: string;
  answer: (preview: LinkPreview) => void;
  fail: () => void;
}

/** What the server says of a ticket in Jira. */
function previewOf(url: string): LinkPreview {
  const name = url.slice(url.lastIndexOf('/') + 1);
  const branch = `tf/${name.toLowerCase()}`;
  return { url, kind: 'ticket', site: 'jira', name, branch, repository: null };
}

/** The box for the link by itself. The typing pauses, and the server answers, when a scenario says so. */
export class TypedLink {
  readonly store = new LinkLookupStore(
    { link: (url) => this.ask(url) },
    { after: (_ms, call) => this.wait(call) },
    () => null,
  );
  private readonly asked: Asked[] = [];
  /** A wait each, also when the same call is put off twice: one that is not called off counts. */
  private readonly waiting = new Set<{ call: () => void }>();

  get askedAbout(): string[] {
    return this.asked.map(({ url }) => url);
  }

  pause(): void {
    const over = [...this.waiting];
    this.waiting.clear();
    for (const { call } of over) call();
  }

  async isAnswered(url: string): Promise<void> {
    this.question(url).answer(previewOf(url));
    await settled();
  }

  async isNotReached(url: string): Promise<void> {
    this.question(url).fail();
    await settled();
  }

  private question(url: string): Asked {
    const asked = this.asked.find((one) => one.url === url);
    if (!asked) throw new Error(`The server was not asked about ${url}.`);
    return asked;
  }

  private ask(url: string): Promise<LinkPreview> {
    return new Promise((resolve, reject) => {
      const fail = () => reject(new TypeError('Failed to fetch'));
      this.asked.push({ url, answer: resolve, fail });
    });
  }

  private wait(call: () => void): () => void {
    const wait = { call };
    this.waiting.add(wait);
    return () => void this.waiting.delete(wait);
  }
}

const settled = () => new Promise((resolve) => setTimeout(resolve));
