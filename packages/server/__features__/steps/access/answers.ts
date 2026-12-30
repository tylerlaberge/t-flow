import { type IncomingHttpHeaders, request } from 'node:http';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** What T-Flow answered, as it came over the wire. */
export interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  /** Empty for the stream of events, which has no end. */
  body: string;
}

export interface Asked {
  method?: 'GET' | 'HEAD';
  /** Whether it shows the key of T-Flow. */
  withKey?: boolean;
  headers?: Record<string, string>;
}

/** What a scenario asked of T-Flow by an address, as any program can, and the last answer. */
export class Answers {
  private answered: Answer | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /**
   * Asks for an address just as it is written: a browser, or `fetch`, would put some of them right first. It
   * follows no address that it is sent on to.
   */
  async ask(path: string, { method = 'GET', withKey = false, headers = {} }: Asked): Promise<void> {
    const { server } = await this.world.tFlow();
    const { hostname, port } = new URL(server.url);
    const { name, value } = server.cookie;
    const shown = { ...(withKey ? { cookie: `${name}=${value}` } : {}), ...headers };
    this.answered = await new Promise<Answer>((resolve, reject) => {
      const asking = request({ hostname, port, path, method, headers: shown }, (answer) => {
        const isStream = answer.headers['content-type']?.startsWith('text/event-stream') ?? false;
        const chunks: Buffer[] = [];
        const done = () =>
          resolve({
            status: answer.statusCode ?? 0,
            headers: answer.headers,
            body: Buffer.concat(chunks).toString(),
          });
        if (isStream) {
          done();
          asking.destroy();
          return;
        }
        answer.on('data', (chunk: Buffer) => chunks.push(chunk));
        answer.on('end', done);
        answer.on('error', reject);
      });
      asking.on('error', reject);
      asking.end();
    });
  }

  get last(): Answer {
    if (this.answered === null) throw new Error('No step before this one asks for an address.');
    return this.answered;
  }
}
