import type { Brought } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** The question whether the human trusts the repository, with what they are told to answer it by. */
export class Question {
  private told: Brought | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Asks T-Flow for it, as the app does when it is opened. */
  async open(): Promise<void> {
    const { api, project } = await this.world.tFlow();
    const { trust } = await api.in(project.id).project();
    if (trust.isGiven) throw new Error('The human is not asked: the repository is trusted.');
    this.told = trust.brings;
  }

  /** What the repository brings, as the human was told when they were asked last. */
  get brings(): Brought {
    if (this.told === null) throw new Error('The human was not told what the repository brings.');
    return this.told;
  }
}
