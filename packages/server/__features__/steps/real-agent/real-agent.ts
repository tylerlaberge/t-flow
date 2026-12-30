import type { AddWork, Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { expect } from 'vitest';

/** How long a real agent may take over one step, and how often a scenario looks. */
export const SLOW = { timeout: 240_000, interval: 2_000 };

/** The real agents of a scenario. They do what the flows of `live.yaml` ask for: something small and exact. */
export class RealAgents {
  private hasBegun = false;
  private titleAtFirst: string | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Has Claude run in the place of the puppets. Once is enough, whatever other agents a scenario has. */
  begin(): void {
    if (this.hasBegun) return;
    this.hasBegun = true;
    this.world.startsWith({ runtime: 'claude', flows: 'live.yaml' });
  }

  /** What the work was called when it was added. */
  get firstTitle(): string {
    if (this.titleAtFirst === null) throw new Error('No step before this one adds work.');
    return this.titleAtFirst;
  }

  /** Adds work that follows the flow of that name. From then on it is "the work". */
  async add(input: AddWork, flow: string): Promise<Work> {
    const { api } = await this.world.tFlow();
    const { flows } = await api.flows();
    const id = flows.find((one) => one.name === flow)?.id;
    if (id === undefined) throw new Error(`There is no flow "${flow}".`);
    const work = await api.addWork({ ...input, flow: id });
    this.world.work.add(work);
    this.titleAtFirst = work.title;
    return work;
  }

  /** Waits until the work is in that state, at that step if one is named. */
  async comesTo(state: Work['state'], step?: string): Promise<void> {
    const now = async () => {
      const work = await this.world.workNow();
      return { state: work.state, step: step === undefined ? undefined : work.step };
    };
    await expect.poll(now, SLOW).toEqual({ state, step });
  }
}
