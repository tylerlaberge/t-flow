import type { TempProject } from '../project/temp-project.js';
import type { TFlowWorld } from './t-flow-world.js';

/** The files that a repository brings, as whoever made it wrote them. */
export class FilesOfTheRepository {
  /** The one that was written last: what "that" is in a step after it. */
  last = '';

  constructor(private readonly world: TFlowWorld) {}

  /** In the checkout alone: nothing is committed by it. */
  async write(file: string, text: string): Promise<TempProject> {
    const { project } = await this.world.repository();
    await project.write(file, text);
    this.last = file;
    return project;
  }
}
