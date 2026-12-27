import type { Entry, EntryOf } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// A piece of work has one session: the transcript of everything its agent did and everything
// that was said to it, as a Claude Code session shows it. It is kept entry by entry, so the app
// can show it live and show it again after a restart.

const kinds = (entries: Entry[]) => entries.map((entry) => entry.kind);

function only<Kind extends Entry['kind']>(entries: Entry[], kind: Kind): EntryOf<Kind>[] {
  return entries.filter((entry): entry is EntryOf<Kind> => entry.kind === kind);
}

test.describe('how a session opens', () => {
  test('with the adding of the work, the first step, and what the agent was told', async ({
    api,
    works,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');

    const { entries } = await api.session(work.id);

    expect(entries).toMatchObject([
      { kind: 'marker', marker: 'added' },
      { kind: 'marker', marker: 'step-started', stage: 'Plan', step: 'Write the plan' },
      { kind: 'instruction' },
    ]);
  });

  test('entries are numbered in the order they were written', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).says('Reading how a request reaches the events route.');

    const { entries } = await api.session(work.id);

    expect(entries.map((entry) => entry.seq)).toEqual([1, 2, 3, 4]);
  });

  test('a session of unknown work is not found', async ({ api }) => {
    await expect(api.session('no-such-work')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});

test.describe('what the agent does', () => {
  test('what it says is kept, in order', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);

    await agent.says('Before I plan, I will read how a request reaches the events route.');
    await agent.says('There is no limiter anywhere in the API today.');

    const { entries } = await api.session(work.id);
    expect(only(entries, 'text').map((entry) => entry.text)).toEqual([
      'Before I plan, I will read how a request reaches the events route.',
      'There is no limiter anywhere in the API today.',
    ]);
  });

  test('a tool call is running from its start until it finishes', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');

    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });
    const [running] = only((await api.session(work.id)).entries, 'tool');
    await call.finishes({
      result: 'exit 0 · 11 passed',
      output: ' Test Files  3 passed (3)\n      Tests  11 passed (11)',
    });
    const [finished] = only((await api.session(work.id)).entries, 'tool');

    expect(running).toMatchObject({
      tool: 'Bash',
      title: 'pnpm vitest run src/dlq',
      state: 'running',
      result: null,
    });
    expect(finished).toMatchObject({
      id: running?.id,
      state: 'done',
      result: 'exit 0 · 11 passed',
      output: ' Test Files  3 passed (3)\n      Tests  11 passed (11)',
    });
  });

  test('a tool call that fails says so', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents
      .of(work)
      .runs(
        { tool: 'Bash', title: 'pnpm vitest run src/dlq' },
        { result: 'exit 1 · 2 failed, 9 passed', failed: true },
      );

    const [call] = only((await api.session(work.id)).entries, 'tool');
    expect(call).toMatchObject({ state: 'failed', result: 'exit 1 · 2 failed, 9 passed' });
  });

  test('an edit carries its diff', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const diff = [
      '@@ -54,3 +54,4 @@ export class DlqRepository {',
      '   async list(filter: DlqFilter = {}) {',
      '-    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);',
      '+    if (!filter.endpointId) return this.db.query(LIST_ALL, []);',
      '+    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);',
      '   }',
    ].join('\n');

    await agents
      .of(work)
      .runs({ tool: 'Edit', title: 'src/dlq/dlq.repository.ts' }, { result: '+2 −1', diff });

    const [edit] = only((await api.session(work.id)).entries, 'tool');
    expect(edit).toMatchObject({ tool: 'Edit', title: 'src/dlq/dlq.repository.ts', diff });
  });

  test('a call made inside a subagent points at the call that started it', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);

    const subagent = await agent.starts({
      tool: 'Agent',
      title: 'code-reviewer · Review the diff',
    });
    await agent.runs({ tool: 'Read', title: 'src/export/csv-stream.ts', inside: subagent });
    await subagent.finishes({ result: '3 findings' });

    const [outer, inner] = only((await api.session(work.id)).entries, 'tool');
    expect(outer?.parent).toBeNull();
    expect(inner).toMatchObject({ tool: 'Read', parent: outer?.id });
  });

  test('thinking is kept with how long it took', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).thinks(12, 'If the worker dedupes on the key, a replay must reuse it.');

    const [thought] = only((await api.session(work.id)).entries, 'thinking');
    expect(thought).toMatchObject({
      seconds: 12,
      text: 'If the worker dedupes on the key, a replay must reuse it.',
    });
  });

  test('the todo list is kept each time the agent rewrites it', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);

    await agent.plans([
      { text: 'Add the token bucket', state: 'current' },
      { text: 'Apply the guard', state: 'pending' },
    ]);
    await agent.plans([
      { text: 'Add the token bucket', state: 'done' },
      { text: 'Apply the guard', state: 'current' },
    ]);

    const lists = only((await api.session(work.id)).entries, 'todos');
    expect(lists).toHaveLength(2);
    expect(lists[1]?.items).toEqual([
      { text: 'Add the token bucket', state: 'done' },
      { text: 'Apply the guard', state: 'current' },
    ]);
  });

  test('its handoff appears where it was made', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).handsOver({ title: 'Plan: rate-limit the events API per API key' });

    const [handedOver] = only((await api.session(work.id)).entries, 'handoff');
    const { handoff } = await api.work(work.id);
    expect(handedOver).toMatchObject({
      handoff: handoff?.id,
      title: 'Plan: rate-limit the events API per API key',
    });
  });
});

test.describe('where an entry belongs', () => {
  test('each entry carries the cycle, the stage and the step it was written in', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Write the tests first');

    await agents.of(work).says('Tests first, and nothing else in this commit.');

    const said = only((await api.session(work.id)).entries, 'text').at(-1);
    expect(said).toMatchObject({ cycle: 1, stage: 'TDD', step: 'Write the tests first' });
  });

  test('an approval and the step it starts are marked, with the human’s note', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');

    await api.approve(work.id, 'Good. Keep it per API key.');

    const { entries } = await api.session(work.id);
    expect(entries.slice(-3)).toMatchObject([
      {
        kind: 'marker',
        marker: 'approved',
        step: 'Approve the plan',
        note: 'Good. Keep it per API key.',
      },
      { kind: 'marker', marker: 'step-started', stage: 'TDD', step: 'Write the tests first' },
      { kind: 'instruction' },
    ]);
  });

  test('a request for changes is marked, and the entries after it are of the next cycle', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');

    await api.requestChanges(work.id, 'Use a token bucket.');

    const { entries } = await api.session(work.id);
    expect(entries.slice(-3)).toMatchObject([
      { kind: 'marker', marker: 'changes-requested', cycle: 1, note: 'Use a token bucket.' },
      { kind: 'marker', marker: 'step-started', cycle: 2, stage: 'Plan', step: 'Write the plan' },
      { kind: 'instruction', cycle: 2 },
    ]);
  });

  test('the end of the work is marked', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await works.finish(work);

    const last = (await api.session(work.id)).entries.at(-1);
    expect(last).toMatchObject({ kind: 'marker', marker: 'done' });
  });
});

test.describe('reading a session', () => {
  test('from a point on gives only what came after', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);
    await agent.says('First.');
    const seen = (await api.session(work.id)).entries.at(-1)?.seq;

    await agent.says('Second.');
    await agent.says('Third.');

    const { entries } = await api.session(work.id, { after: seen });
    expect(kinds(entries)).toEqual(['text', 'text']);
    expect(only(entries, 'text').map((entry) => entry.text)).toEqual(['Second.', 'Third.']);
  });

  test('from the last entry on gives nothing', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const last = (await api.session(work.id)).entries.at(-1)?.seq;

    expect((await api.session(work.id, { after: last })).entries).toEqual([]);
  });
});

test.describe('the live line of a piece of work', () => {
  test('is the tool call that is running', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });

    expect((await api.work(work.id)).live).toBe('Bash pnpm vitest run src/dlq');
  });

  test('is the last thing the agent said, when no tool is running', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);
    await agent.runs({ tool: 'Read', title: 'src/events/events.controller.ts' });

    await agent.says('There is no limiter anywhere in the API today.');

    expect((await api.work(work.id)).live).toBe('There is no limiter anywhere in the API today.');
  });
});

test.describe('what the work has cost', () => {
  test('is what the agent last reported', async ({ api, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);

    await agent.reports({ inputTokens: 120_000, outputTokens: 4_000, costUsd: 0.42 });
    await agent.reports({ inputTokens: 212_000, outputTokens: 9_500, costUsd: 0.81 });

    expect((await api.work(work.id)).usage).toEqual({
      inputTokens: 212_000,
      outputTokens: 9_500,
      costUsd: 0.81,
    });
  });

  test('adds up across the work of the day', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');

    await agents.of(first).reports({ inputTokens: 100_000, outputTokens: 5_000, costUsd: 0.5 });
    await agents.of(second).reports({ inputTokens: 50_000, outputTokens: 1_000, costUsd: 0.25 });

    expect((await api.project()).usageToday).toEqual({
      inputTokens: 150_000,
      outputTokens: 6_000,
      costUsd: 0.75,
    });
  });
});
