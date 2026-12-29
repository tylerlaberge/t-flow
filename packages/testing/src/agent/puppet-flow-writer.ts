import type { ApiClient } from '../api/api-client.js';

/**
 * Claude as the writer of flows, with the test holding its strings. In the tests nothing is asked
 * of Claude: a request for a flow waits until a test says what Claude wrote, and everything
 * Claude was asked can be read back. The same server code asks the real Claude when the runtime
 * is `claude`.
 */
export class PuppetFlowWriter {
  constructor(private readonly api: ApiClient) {}

  /**
   * Writes this as its answer: to the request that has waited longest, or, when none waits, to
   * the next one. So a test may say what Claude writes before or after it is asked.
   */
  writes(text: string): Promise<void> {
    return this.api.post('/puppet/flow-writer/answers', { text });
  }

  /** Writes each of these, one answer after the other. */
  async writesEach(texts: string[]): Promise<void> {
    for (const text of texts) await this.writes(text);
  }

  /** Cannot be asked, in place of an answer: Claude is not signed in, or does not answer. */
  fails(why: string): Promise<void> {
    return this.api.post('/puppet/flow-writer/answers', { failure: why });
  }

  /** Everything it was asked, oldest first: each request whole, as Claude reads it. */
  async asked(): Promise<string[]> {
    return (await this.requests()).asked;
  }

  /** The last thing it was asked. */
  async lastAsked(): Promise<string> {
    const last = (await this.asked()).at(-1);
    if (last === undefined) throw new Error('Claude was asked for no flow.');
    return last;
  }

  /** How many requests wait for its answer now. */
  async waiting(): Promise<number> {
    return (await this.requests()).waiting;
  }

  private requests(): Promise<{ asked: string[]; waiting: number }> {
    return this.api.get('/puppet/flow-writer/requests');
  }
}
