import { describe, expect, test } from 'vitest';
import { WorkRepository } from '../../src/board/work.repository.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { FROM_A_LINK, WorkBench } from '../work/work-bench.js';

/** The board of a server that has just started on a new database. */
function emptyBoard(): WorkRepository {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS);
  return new WorkRepository(database);
}

describe('what queued work will tell its agent', () => {
  test('is read back as it was kept, and whether it holds outside text', () => {
    const works = emptyBoard();
    const { record } = WorkBench.begun(0, FROM_A_LINK).work;
    const briefing = {
      text: 'Your last run stopped with an error: /deploy',
      holdsOutsideText: true,
    };

    works.insert(record);

    expect(works.find(record.id)?.briefing).toEqual(record.briefing);
    works.update({ ...record, briefing });
    expect(works.find(record.id)?.briefing).toEqual(briefing);
  });

  test('is nothing once the agent was told', () => {
    const works = emptyBoard();
    const bench = WorkBench.begun(0, FROM_A_LINK);
    works.insert(bench.work.record);

    bench.work.start();
    works.update(bench.work.record);

    expect(works.find(bench.work.id)?.briefing).toBeNull();
  });
});

describe('an open permission', () => {
  test('is read back with the whole call, and what the runtime knows it by', () => {
    const works = emptyBoard();
    const { work } = WorkBench.begun();
    work.asks({
      kind: 'permission',
      question: 'Write ci.yml',
      detail: null,
      options: [],
      call: {
        removes: null,
        adds: { text: 'on: push', more: 0 },
        rest: null,
        reason: 'It is outside the worktree.',
        blockedPath: '/etc/ci.yml',
      },
      reference: 'call-7f3a',
    });

    works.insert(work.record);

    expect(work.record.question).toMatchObject({ reference: 'call-7f3a' });
    expect(works.find(work.id)?.question).toEqual(work.record.question);
  });
});
