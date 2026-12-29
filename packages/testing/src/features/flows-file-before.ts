import { expect } from 'vitest';
import type { TFlowWorld } from './t-flow-world.js';

/** What the flows file said before a scenario did what it is about, to see what that did to it. */
export class FlowsFileBefore {
  /** `null`: there was no file. */
  private noted: { text: string | null } | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Reads the file as it is now, once: what a later step does to it is no part of "before". */
  async note(): Promise<void> {
    this.noted ??= { text: await this.now() };
  }

  /** What the file said. There has to be one. */
  get said(): string {
    const text = this.noted?.text;
    if (typeof text !== 'string') throw new Error('No step before this one read a flows file.');
    return text;
  }

  async isUnchanged(): Promise<void> {
    if (this.noted === null) throw new Error('No step before this one looked at the flows file.');
    expect(await this.now()).toBe(this.noted.text);
  }

  private async now(): Promise<string | null> {
    const { project } = await this.world.repository();
    return (await project.home.exists('flows.yaml')) ? project.readFlows() : null;
  }
}
