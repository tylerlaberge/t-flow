import { createServer } from 'node:net';

/** Finds a port to listen on: the one T-Flow is known by when it is free, else any that is. */
export class FreePort {
  /** `wanted` when nothing listens on it, or 0, which asks the system for any free port. */
  orAny(wanted: number): Promise<number> {
    return new Promise((resolve) => {
      const probe = createServer();
      probe.once('error', () => resolve(0));
      probe.listen({ port: wanted, host: 'localhost' }, () => probe.close(() => resolve(wanted)));
    });
  }
}
