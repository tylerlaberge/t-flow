import type { ServerKey } from './server-key.js';

const YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * The cookie a browser keeps the key in. Every port of `localhost` shares its cookies, so the
 * name holds the port: two servers, of two home folders, do not overwrite each other's.
 */
export class KeyCookie {
  private readonly name: string;

  constructor(port: number) {
    this.name = `t-flow-key-${port}`;
  }

  /** The `Set-Cookie` header that gives a browser the key. No script reads it, no other site sends it. */
  giving(key: ServerKey): string {
    return `${this.name}=${key.text}; Path=/; Max-Age=${YEAR_SECONDS}; HttpOnly; SameSite=Strict`;
  }

  /** The `Cookie` header of a caller that has the key. */
  showing(key: ServerKey): string {
    return `${this.name}=${key.text}`;
  }

  /** What a `Cookie` header shows under this name. A browser may hold several, for other paths. */
  shownIn(header: string | undefined): string[] {
    const start = `${this.name}=`;
    return (header ?? '')
      .split(';')
      .map((cookie) => cookie.trim())
      .filter((cookie) => cookie.startsWith(start))
      .map((cookie) => cookie.slice(start.length));
  }
}
