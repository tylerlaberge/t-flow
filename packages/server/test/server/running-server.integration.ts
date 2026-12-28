import { createServer, type Server } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ServerKey } from '../../src/access/server-key.js';
import { CannotStart } from '../../src/errors/cannot-start.js';
import { RunningServer } from '../../src/server/running-server.js';

const servers: Server[] = [];
const key = ServerKey.read('K'.repeat(43));
if (key === null) throw new Error('The key of these tests is none.');

/** A server that answers what a test says, after a while. */
async function serverThat(answers: (body: string) => { status: number; told: unknown }, after = 0) {
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += String(chunk);
    await sleep(after);
    const { status, told } = answers(`${request.method} ${request.url} ${body}`);
    response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(told));
  }).listen(0, 'localhost');
  servers.push(server);
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const port = typeof address === 'object' ? address?.port : 0;
  return new RunningServer(process.pid, `http://localhost:${port}`, key as ServerKey);
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const server of servers.splice(0)) server.close();
});

describe('a repository that a server is asked to open', () => {
  test('is waited for as long as it takes: its board may be large, and moves meanwhile', async () => {
    const server = await serverThat(
      () => ({ status: 200, told: { repository: null, told: [] } }),
      400,
    );
    // What Node gives everybody to ask with has lost its patience after five minutes. Here it is sooner.
    const ask = globalThis.fetch;
    vi.stubGlobal('fetch', (url: URL, how: RequestInit) =>
      ask(url, { ...how, signal: AbortSignal.timeout(100) }),
    );

    expect(await server.open({ directory: '/code/switchyard' })).toEqual({
      repository: null,
      told: [],
    });
  });

  test('is refused in the words of the server, and a server that went away is said to have', async () => {
    const heard: string[] = [];
    const server = await serverThat((asked) => {
      heard.push(asked);
      return { status: 409, told: { error: { message: 'It is a symbolic link.' } } };
    });

    await expect(server.open({ directory: '/code/möbel' })).rejects.toThrow(
      'It is a symbolic link.',
    );
    expect(heard).toEqual(['POST /api/repositories {"directory":"/code/möbel"}']);
    expect(await server.answers()).toBe(false);

    servers[0]?.close();
    servers[0]?.closeAllConnections();
    await expect(server.open({ directory: null })).rejects.toThrow(CannotStart);
    await expect(server.open({ directory: null })).rejects.toThrow('did not answer');
  });
});
