import type { Work } from '@t-flow/contract';
import { AttachmentRepository } from '../../../src/attachments/attachment.repository.js';
import { Attachments } from '../../../src/attachments/attachments.js';
import { FileStore } from '../../../src/attachments/file-store.js';
import { WorkRepository } from '../../../src/board/work.repository.js';
import { WorkViews } from '../../../src/board/work-views.js';
import { HandoffRepository } from '../../../src/handoffs/handoff.repository.js';
import { Handoffs } from '../../../src/handoffs/handoffs.js';
import { PlanHoldRepository } from '../../../src/limits/plan-hold.repository.js';
import { ModelChoice } from '../../../src/models/model-choice.js';
import { MessageRepository } from '../../../src/session/message.repository.js';
import { Database } from '../../../src/store/database.js';
import { MIGRATIONS } from '../../../src/store/migrations/index.js';
import { NewWork } from '../../../src/work/new-work.js';
import { twoStageFlow } from '../../fakes/flows.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

const REPOSITORY = 'switchyard';

/** A board as the server reads it for a page, with nothing else of a server around it. */
export class LargeBoard {
  private readonly database = new Database(':memory:');
  private readonly works: WorkRepository;
  private readonly attachments: Attachments;
  private readonly handoffs: HandoffRepository;
  private readonly messages: MessageRepository;
  private count = 0;
  listed: readonly Work[] = [];
  filesRead: number[] = [];
  milliseconds = Number.POSITIVE_INFINITY;

  constructor() {
    this.database.migrate(MIGRATIONS);
    this.works = new WorkRepository(this.database);
    this.attachments = new Attachments(
      new FileStore('', ''),
      new AttachmentRepository(this.database),
      new NumberedIds(),
    );
    this.handoffs = new HandoffRepository(this.database);
    this.messages = new MessageRepository(this.database);
  }

  /** Puts this much work in the queue. It has the ids `w0`, `w1` and so on. */
  fill(works: number, filesOfEach: number): void {
    const record = new NewWork(new NumberedIds(), new TickingClock()).record(
      {
        repository: REPOSITORY,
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
    this.count = works;
    this.database.transaction(() => {
      for (let nth = 0; nth < works; nth += 1) {
        this.works.insert({ ...record, id: `w${nth}`, queueTicket: nth });
        for (let file = 0; file < filesOfEach; file += 1) this.attach(`w${nth}`, `f${nth}-${file}`);
      }
    });
  }

  /** Reads all of it, and takes the time. */
  read(): void {
    const views = this.views();
    const began = performance.now();
    this.listed = views.all();
    for (let nth = 0; nth < this.count; nth += 1) {
      this.filesRead.push(this.attachments.ofWork(`w${nth}`).length);
      this.handoffs.ofWork(`w${nth}`);
      this.messages.queuedOf(`w${nth}`);
    }
    this.milliseconds = performance.now() - began;
  }

  private attach(work: string, id: string): void {
    this.database.run(
      "INSERT INTO attachments (id, work_id, name, media_type, size, added_by, cycle) VALUES (?, ?, 'log', 'text/plain', 1, 'you', 1)",
      id,
      work,
    );
  }

  private views(): WorkViews {
    return new WorkViews(
      this.works,
      new Handoffs(this.handoffs, this.attachments, new NumberedIds(), new TickingClock()),
      this.attachments,
      new ModelChoice(null),
      { of: () => [], count: null },
      new PlanHoldRepository(this.database),
      4,
      { ready: [REPOSITORY], notOnHold: [REPOSITORY] },
    );
  }
}
