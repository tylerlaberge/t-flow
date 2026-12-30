import type { TFlowWorld } from './t-flow-world.js';

/** What a scenario has Claude write when it is asked for a flow. */
export class ClaudesAnswers {
  private readonly texts: string[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** Claude's answer to the next request that has none yet, whether that was made already or is to come. */
  async write(text: string): Promise<void> {
    const { flowWriter } = await this.world.tFlow();
    this.texts.push(text);
    await flowWriter.writes(text);
  }

  /** What it wrote last. */
  get last(): string {
    const text = this.texts.at(-1);
    if (text === undefined) throw new Error('No step before this one had Claude write anything.');
    return text;
  }
}
