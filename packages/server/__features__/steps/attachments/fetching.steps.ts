import type { Download } from '@t-flow/testing/api/api-client';
import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

/** The last file that a scenario fetched, and what came of it. */
class Fetched {
  private name = '';
  private came: Download | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Fetches a file that was attached, or the part of it that a `Range` header names. */
  async fetch(name: string, range?: string): Promise<void> {
    this.name = name;
    await this.fetchFrom(this.world.its(AttachedFiles).called(name).url, range);
  }

  async fetchFrom(url: string, range?: string): Promise<void> {
    const { api } = await this.world.tFlow();
    this.came = await api.download({ url }, range);
  }

  get answer(): Download {
    if (this.came === null) throw new Error('No step before this one fetches a file.');
    return this.came;
  }

  /** The file as the human or the agent had it: one of `fixtures/files`. */
  original(): Promise<Buffer> {
    const samples = new SampleFiles();
    return samples.bytes(samples.path(this.name));
  }
}

When('the file {string} is fetched', (world: TFlowWorld, name: string) =>
  world.its(Fetched).fetch(name),
);

When(
  'a player asks for {string} of the file {string}',
  (world: TFlowWorld, range: string, name: string) => world.its(Fetched).fetch(name, range),
);

When('a file that T-Flow does not have is fetched', (world: TFlowWorld) =>
  world.its(Fetched).fetchFrom('/api/attachments/no-such-attachment'),
);

/** Every byte of it, in an answer that says it is no part. */
Then('the whole file is sent, as {string}', async (world: TFlowWorld, mediaType: string) => {
  const { answer } = world.its(Fetched);
  expect(answer).toMatchObject({ status: 200, contentType: mediaType, contentRange: null });
  expect(answer.bytes.equals(await world.its(Fetched).original())).toBe(true);
});

Then('the text {string} is sent', (world: TFlowWorld, text: string) => {
  const { answer } = world.its(Fetched);
  expect(answer.status).toBe(200);
  expect(answer.bytes.toString()).toBe(text);
});

/** Both ends are counted in. */
Then(
  'the bytes {int} to {int} are sent, and the player is told that they are of {int}',
  async (world: TFlowWorld, first: number, last: number, size: number) => {
    const { answer } = world.its(Fetched);
    expect(answer).toMatchObject({ status: 206, contentRange: `bytes ${first}-${last}/${size}` });
    const part = (await world.its(Fetched).original()).subarray(first, last + 1);
    expect(answer.bytes.equals(part)).toBe(true);
  },
);

Then('the answer has the status {int}', (world: TFlowWorld, status: number) => {
  expect(world.its(Fetched).answer.status).toBe(status);
});
