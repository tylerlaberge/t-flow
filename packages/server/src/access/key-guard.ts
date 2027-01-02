import { Refusal } from '../errors/refusal.js';
import { KeyCookie } from './key-cookie.js';
import { KeyEraser } from './key-eraser.js';
import type { Passes } from './passes.js';
import type { ServerKey } from './server-key.js';

/** What of a request says that its caller has the key. */
export interface Shown {
  /** The `Cookie` header. */
  cookie: string | undefined;
  /** The port the request came in on. */
  port: number;
}

/** Where a page address with a key or a pass in it leads, and the cookie the browser gets there. */
export interface Entry {
  address: string;
  /** `null`: it was not the key, nor a pass that is good, and the browser is given nothing. */
  cookie: string | null;
}

/**
 * Lets callers in who have the key of this server, and gives the key to the browser that opens
 * the address `t-flow start` prints, or the one it starts the browser with. T-Flow starts agents that run commands and takes the word
 * at every gate, so it is not enough to be on this machine: other users are, and so are agents.
 */
export class KeyGuard {
  constructor(
    private readonly key: ServerKey,
    private readonly passes: Passes,
  ) {}

  /** Keeps the key that it asks for out of what is answered. */
  get eraser(): KeyEraser {
    return KeyEraser.of(this.key);
  }

  /** Refuses a request to the API that does not show the key. */
  check({ cookie, port }: Shown): void {
    if (new KeyCookie(port).shownIn(cookie).some((shown) => this.key.matches(shown))) return;
    throw new Refusal(
      'no_key',
      'T-Flow answers only who has its key. Run t-flow status, and open the address it prints.',
    );
  }

  /**
   * What to answer a browser that asks for this page: the same address without the key or the
   * pass, so that it stays out of the history and of what is copied. `null`: it carries neither.
   */
  entryAt(path: string, origin: string, port: number): Entry | null {
    if (!path.startsWith('/')) return null;
    // Whole, with the server's own origin: `//name` alone would lead a browser to another site.
    const address = new URL(`${origin}${path}`);
    const key = address.searchParams.get('key');
    const pass = address.searchParams.get('pass');
    if (key === null && pass === null) return null;
    address.searchParams.delete('key');
    address.searchParams.delete('pass');
    const isLetIn = this.key.matches(key ?? '') || this.passes.take(pass ?? '');
    return {
      address: address.href,
      cookie: isLetIn ? new KeyCookie(port).giving(this.key) : null,
    };
  }
}
