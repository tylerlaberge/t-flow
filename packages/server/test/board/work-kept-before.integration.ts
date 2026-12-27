import { describe, expect, test } from 'vitest';
import { WorkRepository } from '../../src/board/work.repository.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { twoStageFlow } from '../fakes/flows.js';

// T-Flow is updated under a board that has work on it. What an earlier version kept is still
// read, though it knew nothing of models.

/** A database as the version before models left it, with one piece of work, then updated. */
function updatedDatabase(): Database {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS.filter((migration) => migration.id <= 2));
  const { model: _unknownThen, ...flow } = { model: null, ...twoStageFlow() };
  database.run(
    `INSERT INTO work (
       id, title, description, source, flow, state, cycle, position, step_times, resumed, branch,
       base_commit, input_tokens, output_tokens, cost_usd, added_at
     ) VALUES (
       'work-1', 'Bump Node to 22', 'Bump Node to 22', '{"kind":"described"}', ?, 'working', 1, 0,
       '[null,null,null,null]', 0, 'tf/bump-node-to-22', 'abc123', 0, 0, 0, '2026-12-20T09:00:00Z'
     )`,
    JSON.stringify(flow),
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
});
