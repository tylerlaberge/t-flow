import { relative } from 'node:path';
import type { KnownRepository } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** How a repository stands, as a feature says it. */
export function inWords(standing: KnownRepository['standing']): string {
  return standing.replace('-', ' ');
}

/** The folders of a scenario, by the names that its feature has for them. */
export class OnTheDisk {
  constructor(private readonly world: TFlowWorld) {}

  /** Names a folder from the one that every repository of the scenario is in: `work/switchyard`. */
  async namer(): Promise<(directory: string) => string> {
    const { project } = await this.world.repository();
    const all = project.outside('.');
    return (directory) => relative(all, directory);
  }
}
