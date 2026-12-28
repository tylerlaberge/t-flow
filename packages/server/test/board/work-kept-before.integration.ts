import { describe, expect, test } from 'vitest';
import { WorkRepository } from '../../src/board/work.repository.js';
import { PlanHoldRepository } from '../../src/limits/plan-hold.repository.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { twoStageFlow } from '../fakes/flows.js';

// T-Flow is updated under a board that has work on it. What an earlier version kept is still
// read, though it knew nothing of models.

/** A database as the version before models left it, with one piece of work, then updated. */
function updatedDatabase(): Database {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS.filter((migration) => migration.id <= 2));
  const { model: _unknownThen, ...flow } = twoStageFlow();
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

  test('has a context that is not known, until its agent says how full it is', () => {
    const works = new WorkRepository(updatedDatabase());
    const work = works.find('work-1');
    if (!work) throw new Error('The work is gone.');

    works.update({ ...work, context: { tokens: 46_000, window: 1_000_000 } });

    expect(work.context).toBeNull();
    expect(works.find('work-1')?.context).toEqual({ tokens: 46_000, window: 1_000_000 });
  });

  test('is held up by no limit of the plan', () => {
    const database = updatedDatabase();

    expect(new WorkRepository(database).find('work-1')?.planLimit).toBeNull();
    expect(new PlanHoldRepository(database).find()).toBeNull();
  });
});
