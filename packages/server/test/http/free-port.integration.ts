import { createServer, type Server } from 'node:http';
import { afterEach, describe, expect, test } from 'vitest';
import { FreePort } from '../../src/http/free-port.js';

const others: Server[] = [];

/** The port of some other program that listens at this address of the machine. */
async function takenAt(address: string): Promise<number> {
  const other = createServer().listen(0, address);
  others.push(other);
  await new Promise((resolve) => other.once('listening', resolve));
  const listens = other.address();
  return typeof listens === 'object' ? (listens?.port ?? 0) : 0;
}

afterEach(() => {
  for (const other of others.splice(0)) other.close();
});

describe('the port that T-Flow is known by', () => {
  // `localhost` is several addresses, and a browser goes to another when it finds nobody at the first.
  test('is left to a program that has it, whichever address of this machine it listens at', async () => {
    for (const address of ['127.0.0.1', '::1', '0.0.0.0', '::']) {
      expect([address, await new FreePort().orAny(await takenAt(address))]).toEqual([address, 0]);
    }
  });

  test('is taken when nobody has it', async () => {
    const port = await takenAt('127.0.0.1');
    const [other] = others.splice(0);
    await new Promise((resolve) => other?.close(resolve));

    expect(await new FreePort().orAny(port)).toBe(port);
  });
});
