import { describe, expect, test } from 'vitest';
import { AttachmentRepository } from '../../src/attachments/attachment.repository.js';
import { Attachments } from '../../src/attachments/attachments.js';
import { FileStore } from '../../src/attachments/file-store.js';
import { WorkRepository } from '../../src/board/work.repository.js';
import { WorkViews } from '../../src/board/work-views.js';
import { HandoffRepository } from '../../src/handoffs/handoff.repository.js';
import { Handoffs } from '../../src/handoffs/handoffs.js';
import { PlanHoldRepository } from '../../src/limits/plan-hold.repository.js';
import { ModelChoice } from '../../src/models/model-choice.js';
import { MessageRepository } from '../../src/session/message.repository.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { NewWork } from '../../src/work/new-work.js';
import { twoStageFlow } from '../fakes/flows.js';
import { NumberedIds } from '../fakes/numbered-ids.js';
import { TickingClock } from '../fakes/ticking-clock.js';

const WORKS = 10_000;
const FILES_OF_EACH = 10;

/** A board that ten thousand pieces of work queue on, with a hundred thousand attached files. */
function largeBoard() {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS);
  const works = new WorkRepository(database);
  const clock = new TickingClock();
  const record = new NewWork(new NumberedIds(), clock).record(
    {
      repository: 'switchyard',
      title: 'One of many',
      description: 'One of many',
      note: null,
      source: { kind: 'described' },
      links: [],
      flow: twoStageFlow(),
      modelPicked: null,
    },
    { branch: 'tf/one', worktree: '/worktrees/one', baseCommit: 'abc' },
  );
  database.transaction(() => {
    for (let nth = 0; nth < WORKS; nth += 1) {
      works.insert({ ...record, id: `w${nth}`, queueTicket: nth });
      for (let file = 0; file < FILES_OF_EACH; file += 1) {
        database.run(
          "INSERT INTO attachments (id, work_id, name, media_type, size, added_by, cycle) VALUES (?, ?, 'log', 'text/plain', 1, 'you', 1)",
          `f${nth}-${file}`,
          `w${nth}`,
        );
      }
    }
  });
  const attachments = new Attachments(
    new FileStore('', ''),
    new AttachmentRepository(database),
    new NumberedIds(),
  );
  const handoffs = new HandoffRepository(database);
  const views = new WorkViews(
    works,
    new Handoffs(handoffs, attachments, new NumberedIds(), clock),
    attachments,
    new ModelChoice(null),
    { of: () => [], count: null },
    new PlanHoldRepository(database),
    4,
    { ready: ['switchyard'], notOnHold: ['switchyard'] },
  );
  return { views, attachments, handoffs, messages: new MessageRepository(database) };
}

describe('a board far larger than any that a person fills', () => {
  // One server shows it to every page and makes every move, and does nothing else meanwhile.
  test('is listed and read in a moment, so that nobody waits for it', () => {
    const { views, attachments, handoffs, messages } = largeBoard();
    const began = performance.now();

    const all = views.all();
    for (let nth = 0; nth < WORKS; nth += 1) {
      attachments.ofWork(`w${nth}`);
      handoffs.ofWork(`w${nth}`);
      messages.queuedOf(`w${nth}`);
    }

    expect(performance.now() - began).toBeLessThan(5_000);
    expect(all).toHaveLength(WORKS);
    expect(all[42]).toMatchObject({ attachments: FILES_OF_EACH, queuePosition: 43 });
    expect(attachments.countOfWork('w42')).toBe(FILES_OF_EACH);
  }, 120_000);
});
