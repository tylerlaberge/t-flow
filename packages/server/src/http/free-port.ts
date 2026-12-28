import { lookup } from 'node:dns/promises';
import { connect, createServer } from 'node:net';

/** Finds a port to listen on: the one T-Flow is known by when it is free, else any that is. */
export class FreePort {
  /** `wanted` when nobody has it, or 0, which asks the system for any free port. */
  async orAny(wanted: number): Promise<number> {
    // `localhost` is several addresses, and T-Flow may get the port at one while another program has it at
    // the next. A browser that finds T-Flow away for a moment goes on to that one, and stays there.
    const addresses = await lookup('localhost', { all: true });
    const answers = await Promise.all(
      addresses.map(({ address }) => this.isAnswered(wanted, address)),
    );
    return !answers.includes(true) && (await this.canBeHad(wanted)) ? wanted : 0;
  }

  private isAnswered(port: number, host: string): Promise<boolean> {
    return new Promise((resolve) => {
      const probe = connect({ port, host });
      const say = (isAnswered: boolean) => {
        probe.destroy();
        resolve(isAnswered);
      };
      probe.once('connect', () => say(true)).once('error', () => say(false));
    });
  }

  private canBeHad(port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const probe = createServer();
      probe.once('error', () => resolve(false));
      probe.listen({ port, host: 'localhost' }, () => probe.close(() => resolve(true)));
    });
  }
}
