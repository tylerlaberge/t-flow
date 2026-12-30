import type { ApiClient } from '../api/api-client.js';
import type { Entry, Work } from '../api/types.js';
import type { TempProject } from '../project/temp-project.js';
import type { TFlowWorld } from './t-flow-world.js';

/** A piece of work as it was in the copy that is gone, and all that its session said. */
export interface WorkBefore {
  work: Work;
  session: Entry[];
}

/**
 * quietloop/switchyard at another place, or in another copy, than T-Flow knows it by: the human deleted it
 * and cloned it again, or moved its folder. T-Flow is stopped meanwhile, and is started where it is now. It
 * has the same address there, so that everything that asks it goes on to do so.
 */
export class NewCopy {
  private made: TempProject | null = null;
  private readonly before = new Map<string, WorkBefore>();

  constructor(private readonly world: TFlowWorld) {}

  /** The copy that T-Flow ran in is deleted, git's own folder and all. */
  async firstIsDeleted(): Promise<void> {
    const { project } = await this.world.tFlow();
    await this.tFlowStops();
    await project.deleteLocalCopy();
  }

  /** The human clones it from its remote, into this folder beside the others: `work/switchyard`. */
  async isClonedInto(folder: string): Promise<void> {
    const { project } = await this.world.repository();
    this.made = await project.cloneFromRemote(folder);
  }

  /** The whole folder is at this place now, with git's own folder and the worktrees in it. */
  async isMovedTo(folder: string): Promise<void> {
    const { project } = await this.world.tFlow();
    await this.tFlowStops();
    this.made = await (this.made ?? project).moveTo(folder);
  }

  /** `t-flow start`, typed in it. Nobody has said yet that they trust it. */
  async tFlowStartsThere(): Promise<void> {
    const { server } = await this.world.repository();
    await server.stop();
    await server.startAndAskIn(this.project);
  }

  /** Stops T-Flow, and keeps what the board said of all work until then. */
  private async tFlowStops(): Promise<void> {
    const { server, api } = await this.world.tFlow();
    for (const work of await api.listWork()) {
      this.before.set(work.id, { work, session: (await api.session(work.id)).entries });
    }
    await server.stop();
  }

  /** A piece of work as it was when T-Flow last ran in the first copy. */
  workBefore(id: string): WorkBefore {
    const found = this.before.get(id);
    if (!found) throw new Error('This work was not on the board when the first copy was there.');
    return found;
  }

  /** The copy itself, as it lies on the disk. */
  get project(): TempProject {
    if (this.made === null) throw new Error('No step before this one makes a new copy.');
    return this.made;
  }

  /** The server's API, asked about the repository there, by the name that T-Flow has for it. */
  async api(): Promise<ApiClient> {
    const { api, server } = await this.world.tFlow();
    if (server.openedIn === null) throw new Error('T-Flow was started in no repository.');
    return api.in(server.openedIn);
  }
}
