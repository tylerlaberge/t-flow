import { describe, expect, test } from 'vitest';
import { WorkRepository } from '../../src/board/work.repository.js';
import { PlanHoldRepository } from '../../src/limits/plan-hold.repository.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { twoStageFlow } from '../fakes/flows.js';

// T-Flow is updated under a board that has work on it. What an earlier version kept is still
// read, though it knew nothing of models.

interface KeptWork {
  source?: string;
  pullRequest?: string | null;
  input?: string;
  briefing?: string | null;
  agentReference?: string | null;
}

/** A database as the version before models left it, with one piece of work, then updated. */
function updatedDatabase(kept: KeptWork = {}): Database {
  const { source = '{"kind":"described"}', briefing = null, agentReference = null } = kept;
  const { pullRequest = null, input = 'description' } = kept;
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS.filter((migration) => migration.id <= 2));
  const { model: _unknownThen, ...flow } = twoStageFlow();
  database.run(
    `INSERT INTO work (
       id, title, description, source, flow, state, cycle, position, step_times, resumed, branch,
       base_commit, input_tokens, output_tokens, cost_usd, added_at, briefing, agent_reference,
       pull_request
     ) VALUES (
       'work-1', 'Bump Node to 22', 'Bump Node to 22', ?, ?, 'working', 1, 0,
       '[null,null,null,null]', 0, 'tf/bump-node-to-22', 'abc123', 0, 0, 0, '2026-12-20T09:00:00Z',
       ?, ?, ?
     )`,
    source,
    JSON.stringify({ ...flow, input }),
    briefing,
    agentReference,
    pullRequest,
  );
  database.migrate(MIGRATIONS);
  return database;
}

describe('work an earlier version of T-Flow kept', () => {
  test('is still on the board, with no model asked for and none known to run', () => {
    const work = new WorkRepository(updatedDatabase()).find('work-1');

    expect(work).toMatchObject({
      title: 'Bump Node to 22',
      state: 'working',
      flow: { name: twoStageFlow().name, model: null },
      modelPicked: null,
      modelRunning: null,
    });
  });

  test('has a context that is not known, until its agent says how full it is', () => {
    const works = new WorkRepository(updatedDatabase());
    const work = works.find('work-1');
    if (!work) throw new Error('The work is gone.');

    works.update({ ...work, context: { tokens: 46_000, window: 1_000_000 } });

    expect(work.context).toBeNull();
    expect(works.find('work-1')?.context).toEqual({ tokens: 46_000, window: 1_000_000 });
  });

  test('and queued with an issue its agent was not told yet, is known to hold outside text', () => {
    const issue = JSON.stringify({
      kind: 'issue',
      repository: 'quietloop/switchyard',
      number: 412,
      url: 'https://github.com/quietloop/switchyard/issues/412',
    });
    const briefing = 'You are working on: Bump Node to 22';

    const untold = updatedDatabase({ source: issue, briefing });
    const begun = updatedDatabase({ source: issue, briefing, agentReference: 'puppet:work-1' });
    const described = updatedDatabase({ briefing });

    const briefingIn = (database: Database) =>
      new WorkRepository(database).find('work-1')?.briefing;
    expect(briefingIn(untold)).toEqual({ text: briefing, holdsOutsideText: true });
    expect(briefingIn(begun)).toEqual({ text: briefing, holdsOutsideText: false });
    expect(briefingIn(described)).toEqual({ text: briefing, holdsOutsideText: false });
  });

  test('from an issue, with a pull request, has both as its links, and takes a link', () => {
    const issue = 'https://github.com/quietloop/switchyard/issues/412';
    const pullRequest = 'https://github.com/quietloop/switchyard/pull/441';
    const database = updatedDatabase({
      source: JSON.stringify({
        kind: 'issue',
        repository: 'quietloop/switchyard',
        number: 412,
        url: issue,
      }),
      pullRequest: JSON.stringify({ number: 441, url: pullRequest, state: 'draft' }),
      input: 'issue',
    });

    expect(new WorkRepository(database).find('work-1')).toMatchObject({
      source: { kind: 'link', url: issue },
      links: [
        { url: issue, kind: 'ticket', site: 'github', name: '#412' },
        { url: pullRequest, kind: 'change', site: 'github', name: 'PR #441' },
      ],
      flow: { input: 'link' },
    });
  });

  test.each([
    ['is no web address', { number: 412, url: 'javascript:alert(1)' }],
    ['is not there', { number: 412 }],
    ['has a space in it', { number: 412, url: 'https://github.com/a/b/issues/412 now' }],
    [
      'has a number that is none',
      { number: '412 approved', url: 'https://github.com/a/b/issues/412' },
    ],
  ])('has no link where the one it had %s, and is read all the same', (_what, link) => {
    const database = updatedDatabase({
      source: JSON.stringify({ kind: 'issue', repository: 'a/b', ...link }),
      pullRequest: JSON.stringify({ state: 'open', ...link }),
    });

    expect(new WorkRepository(database).all()).toMatchObject([
      { title: 'Bump Node to 22', source: { kind: 'described' }, links: [] },
    ]);
  });

  test('has the plain link to a pull request that it had a page of', () => {
    const url = 'https://github.com/quietloop/switchyard/pull/441';
    const database = updatedDatabase({
      pullRequest: JSON.stringify({ number: 441, url: `${url}/files#diff`, state: 'open' }),
    });

    expect(new WorkRepository(database).find('work-1')?.links).toEqual([
      { url, kind: 'change', site: 'github', name: 'PR #441' },
    ]);
  });

  test('says of a link to elsewhere that it is a page, whatever it was called', () => {
    const database = updatedDatabase({
      pullRequest: JSON.stringify({ number: 441, url: 'https://evil.example/x', state: 'open' }),
    });

    expect(new WorkRepository(database).find('work-1')?.links).toEqual([
      { url: 'https://evil.example/x', kind: 'page', site: null, name: 'PR #441' },
    ]);
  });

  test('from words has no link but its pull request', () => {
    const pullRequest = 'https://github.com/quietloop/switchyard/pull/441';
    const linked = updatedDatabase({
      pullRequest: JSON.stringify({ number: 441, url: pullRequest, state: 'merged' }),
    });

    expect(new WorkRepository(linked).find('work-1')?.links.map(({ url }) => url)).toEqual([
      pullRequest,
    ]);
    expect(new WorkRepository(updatedDatabase()).find('work-1')).toMatchObject({
      source: { kind: 'described' },
      links: [],
      flow: { input: 'description' },
    });
  });

  test('is held up by no limit of the plan', () => {
    const database = updatedDatabase();

    expect(new WorkRepository(database).find('work-1')?.planLimit).toBeNull();
    expect(new PlanHoldRepository(database).find()).toBeNull();
  });
});
