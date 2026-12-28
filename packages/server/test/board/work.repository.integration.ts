import { describe, expect, test } from 'vitest';
import { WorkRepository } from '../../src/board/work.repository.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { FROM_AN_ISSUE, WorkBench } from '../work/work-bench.js';

/** The board of a server that has just started on a new database. */
function emptyBoard(): WorkRepository {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS);
  return new WorkRepository(database);
}

describe('what queued work will tell its agent', () => {
  test('is read back as it was kept, and whether it holds outside text', () => {
    const works = emptyBoard();
    const { record } = WorkBench.begun(0, FROM_AN_ISSUE).work;

    works.insert(record);

    expect(record.briefing).toMatchObject({ holdsOutsideText: true });
    expect(works.find(record.id)?.briefing).toEqual(record.briefing);
  });

  test('is nothing once the agent was told', () => {
    const works = emptyBoard();
    const bench = WorkBench.begun(0, FROM_AN_ISSUE);
    works.insert(bench.work.record);

    bench.work.start();
    works.update(bench.work.record);

    expect(works.find(bench.work.id)?.briefing).toBeNull();
  });
});
