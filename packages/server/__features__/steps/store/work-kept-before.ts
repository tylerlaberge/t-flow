import { WorkRepository } from '../../../src/board/work.repository.js';
import { PlanHoldRepository } from '../../../src/limits/plan-hold.repository.js';
import { Database } from '../../../src/store/database.js';
import { MIGRATIONS } from '../../../src/store/migrations/index.js';
import type { WorkRecord } from '../../../src/work/work-record.js';
import { twoStageFlow } from '../../fakes/flows.js';

/** An issue or a pull request as that version kept one. It may lack anything, or have what is none of it. */
export interface KeptLink {
  number?: number | string;
  url?: string;
}

const REPOSITORY = 'quietloop/switchyard';

/**
 * The work "Bump Node to 22", as one of the first versions of T-Flow kept it, which knew nothing of models,
 * links and limits. What it had is said first, and then T-Flow is updated under it.
 */
export class WorkKeptBefore {
  issue: KeptLink | null = null;
  pullRequest: KeptLink | null = null;
  briefing: string | null = null;
  agentReference: string | null = null;
  private updated: Database | null = null;

  get works(): WorkRepository {
    return new WorkRepository(this.database);
  }

  get work(): WorkRecord {
    const [work, ...others] = this.works.all();
    if (!work || others.length > 0) throw new Error('There is not one piece of work.');
    return work;
  }

  get planHold() {
    return new PlanHoldRepository(this.database).find();
  }

  update(): void {
    const database = new Database(':memory:');
    database.migrate(MIGRATIONS.filter((migration) => migration.id <= 2));
    const { model: _unknownThen, ...flow } = twoStageFlow();
    const source =
      this.issue === null
        ? { kind: 'described' }
        : { kind: 'issue', repository: REPOSITORY, ...this.issue };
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
      JSON.stringify(source),
      JSON.stringify({ ...flow, input: this.issue === null ? 'description' : 'issue' }),
      this.briefing,
      this.agentReference,
      this.pullRequest && JSON.stringify({ state: 'open', ...this.pullRequest }),
    );
    database.migrate(MIGRATIONS);
    this.updated = database;
  }

  private get database(): Database {
    if (this.updated === null) throw new Error('No step before this one updates T-Flow.');
    return this.updated;
  }
}
