import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const KEY_BYTES = 32;
/** 32 bytes, written so that an address, a cookie and a file all take them as they are. */
const WRITTEN = /^[\w-]{43}$/;

const digest = (text: string) => createHash('sha256').update(text).digest();

/**
 * The key of the server. Whoever shows it acts as the developer: starts agents, and
 * approves what they hand over. So it is given to the developer's browser, and to no agent.
 */
export class ServerKey {
  private constructor(readonly text: string) {}

  static random(): ServerKey {
    return new ServerKey(randomBytes(KEY_BYTES).toString('base64url'));
  }

  /** A key as it was written down. `null`: this is not a whole one. */
  static read(written: string): ServerKey | null {
    return WRITTEN.test(written) ? new ServerKey(written) : null;
  }

  /** True for the same key. How long it takes says nothing of how nearly right a wrong one is. */
  matches(shown: string): boolean {
    return timingSafeEqual(digest(shown), digest(this.text));
  }

  /**
   * The key by which a heavy command asks for its turn, and does nothing else. An agent's shell
   * can read it, and nobody can tell this key from it. It is the same for as long as this one is,
   * so that a command that waits is let in by the next server too.
   */
  get forTurns(): ServerKey {
    return new ServerKey(createHmac('sha256', this.text).update('turns').digest('base64url'));
  }

  /**
   * The address that opens the app of the server at this one, with the key, and says which repository
   * it is opened in. `null`: in none.
   */
  addressOn(url: string, repository: string | null): string {
    const address = new URL(url);
    address.searchParams.set('key', this.text);
    if (repository !== null) address.searchParams.set('in', repository);
    return address.href;
  }
}
