import type { Models } from '@t-flow/contract';
import type { AgentRuntime } from '../agents/agent-runtime.js';
import type { RepositoryOnBoard } from '../repositories/repository-on-board.js';

/** The models there are to pick from, and the one an agent runs with when none is picked. */
export class ModelCatalog {
  constructor(
    private readonly runtime: AgentRuntime,
    /** The model the settings name for every agent. `null`: they name none. */
    private readonly ofSettings: string | null,
  ) {}

  /** `repository`: where the agent would run, since a project may name a model for itself. */
  async read(repository: RepositoryOnBoard | null): Promise<Models> {
    const isThere = repository !== null && (await repository.look()) !== 'not-there';
    const offered = await this.runtime.models(isThere ? repository.record.root : null);
    if (this.ofSettings === null) return offered;
    const named = offered.models.find(
      (model) => model.id === this.ofSettings || model.alias === this.ofSettings,
    );
    return { models: offered.models, default: named?.id ?? this.ofSettings };
  }
}
