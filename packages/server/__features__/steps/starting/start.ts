import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** A start of T-Flow that a scenario is about, and what came of it. */
export class Start {
  private refused: string | null = null;
  private isUnexpected = false;

  constructor(private readonly world: TFlowWorld) {}

  /** Starts T-Flow in the repository. That it does not start is kept for the step that says so. */
  async attempt(): Promise<void> {
    await this.world.closing.add(() => this.endsAsExpected());
    const { server } = await this.world.repository();
    try {
      await this.world.tFlow();
    } catch (error) {
      if (server.running) throw error;
      this.refused = server.output;
      this.isUnexpected = true;
    }
  }

  /** What T-Flow said in place of starting. */
  get refusal(): string {
    if (this.refused === null) throw new Error('T-Flow started, or no step has started it.');
    this.isUnexpected = false;
    return this.refused;
  }

  private endsAsExpected(): void {
    if (this.isUnexpected) throw new Error(`T-Flow did not start:\n${this.refused}`);
  }
}
