/** What of a request says whom it was meant for, and which page sent it. */
export interface Addressed {
  /** The `Host` header: the address the caller asked for. */
  host: string | undefined;
  /** The `Origin` header: the site of the page that sent the request, when a page did. */
  origin: string | undefined;
  /** The port the request came in on. */
  port: number;
}

/** The names by which this machine reaches a server of its own. */
const THIS_MACHINE = ['localhost', '127.0.0.1', '[::1]'];
const WEB_PORT = 80;

/**
 * Decides whether a request was meant for this server. T-Flow listens on this machine only, but
 * a page of any website can still reach a server here: its site's name is made to point at this
 * machine (DNS rebinding), or it simply posts across sites. Such a request names another host,
 * or carries the other site as its origin, and T-Flow starts agents that run commands: so only
 * a request addressed to the server's own address, from its own pages if from any, is let in.
 */
export class OwnAddress {
  allows(request: Addressed): boolean {
    const own = this.namesOn(request.port);
    if (request.host === undefined || !own.includes(request.host.toLowerCase())) return false;
    if (request.origin === undefined) return true;
    return own.some((name) => request.origin === `http://${name}`);
  }

  /** The server's own address under each name of this machine, as a `Host` header writes it. */
  private namesOn(port: number): string[] {
    const withPort = THIS_MACHINE.map((name) => `${name}:${port}`);
    return port === WEB_PORT ? [...withPort, ...THIS_MACHINE] : withPort;
  }
}
