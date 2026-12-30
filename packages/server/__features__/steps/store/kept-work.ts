import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { WorkRepository } from '../../../src/board/work.repository.js';
import { Database } from '../../../src/store/database.js';
import { MIGRATIONS } from '../../../src/store/migrations/index.js';
import type { WorkRecord } from '../../../src/work/work-record.js';
import { WorkByItself } from '../work/work-by-itself.js';

/** The work by itself of a scenario, in the database of a server that has just started on a new one. */
export class WorkInTheStore {
  private readonly works: WorkRepository;
  private isThere = false;
  /** As it was when it was last put there. */
  kept: WorkRecord | null = null;

  constructor(private readonly world: TFlowWorld) {
    const database = new Database(':memory:');
    database.migrate(MIGRATIONS);
    this.works = new WorkRepository(database);
  }

  keep(): void {
    const { record } = this.world.its(WorkByItself).work;
    if (this.isThere) this.works.update(record);
    else this.works.insert(record);
    this.isThere = true;
    this.kept = structuredClone(record);
  }

  /** As the database has it now. */
  get readBack(): WorkRecord {
    const work = this.kept && this.works.find(this.kept.id);
    if (!work) throw new Error('No step before this one had the work kept.');
    return work;
  }
}
