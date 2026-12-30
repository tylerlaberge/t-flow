import { once } from 'node:events';
import { createServer } from 'node:http';
import { setTimeout as pass } from 'node:timers/promises';
import type { OpenedRepository } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { ServerKey } from '../../../src/access/server-key.js';
import { RunningServer } from '../../../src/server/running-server.js';

/** What the server of a scenario answers to whatever it is asked, and after how long. */
export interface Answering {
  status: number;
  body: unknown;
  after: number;
}

/** The T-Flow that runs, as a start speaks to it, with a server of the scenario's in its place. */
export class ServerThatRuns {
  /** All that it was sent: `POST /api/repositories {…}`. */
  readonly heard: string[] = [];
  private spokenTo: RunningServer | null = null;
  opened: OpenedRepository | null = null;
  failure: unknown = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Starts it. What it gives back ends it, with every connection that it has. */
  async answers({ status, body, after }: Answering): Promise<() => Promise<void>> {
    const server = createServer(async (request, response) => {
      let sent = '';
      for await (const chunk of request) sent += String(chunk);
      this.heard.push(`${request.method} ${request.url} ${sent}`.trim());
      await pass(after);
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    }).listen(0, 'localhost');
    await once(server, 'listening');
    const end = async () => {
      if (!server.listening) return;
      server.close();
      server.closeAllConnections();
      await once(server, 'close');
    };
    await this.world.closing.add(end);
    const address = server.address();
    if (typeof address !== 'object' || address === null) throw new Error('It has no port.');
    this.spokenTo = new RunningServer(
      process.pid,
      `http://localhost:${address.port}`,
      ServerKey.random(),
    );
    return end;
  }

  get server(): RunningServer {
    if (this.spokenTo === null) throw new Error('No step before this one has a T-Flow that runs.');
    return this.spokenTo;
  }

  /** Has it open the repository in this folder. That it fails is kept for the step that says so. */
  async open(directory: string | null): Promise<void> {
    try {
      this.opened = await this.server.open({ directory });
    } catch (error) {
      this.failure = error;
    }
  }
}
