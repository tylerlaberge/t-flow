import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PuppetAgents } from '../agent/puppet-agent.js';
import type { ApiClient } from '../api/api-client.js';
import type { AddWork, StepState, Work } from '../api/types.js';

const MOST_STEPS = 40;

/**
 * Adds work and takes it to where a test begins. It does what a test would otherwise spell out
 * step by step: the agent hands each of its steps over, and the human approves each gate.
 */
export class WorkDriver {
  constructor(
    private readonly api: ApiClient,
    private readonly agents: PuppetAgents,
  ) {}

  /** Adds work the human describes. The first line of the description is its title. */
  add(description = 'Rate-limit the events API per API key', input: AddWork = {}): Promise<Work> {
    return this.api.addWork({ description, ...input });
  }

  /** Adds work and walks it to the step with this name. */
  async addAt(stepName: string, input: AddWork = {}): Promise<Work> {
    const description = input.description ?? 'Rate-limit the events API per API key';
    return this.walkTo(await this.add(description, input), stepName);
  }

  /** Hands over and approves until the work stands at the step with this name. */
  async walkTo(work: Pick<Work, 'id'>, stepName: string): Promise<Work> {
    let current = await this.api.work(work.id);
    for (let moves = 0; moves < MOST_STEPS && current.step !== stepName; moves += 1) {
      current = await this.move(current);
    }
    if (current.step !== stepName) {
      throw new Error(`"${current.title}" never reached the step "${stepName}".`);
    }
    return current;
  }

  /** Reads a file of the work's worktree, as its agent left it. */
  async file(work: Pick<Work, 'id'>, pathInWorktree: string): Promise<string> {
    const { worktree, title } = await this.api.work(work.id);
    if (!worktree) throw new Error(`"${title}" has no worktree.`);
    return readFile(join(worktree, pathInWorktree), 'utf8');
  }

  /** What a file of the worktree says by now, for a test that waits for it. Empty until it is there. */
  async written(work: Pick<Work, 'id'>, pathInWorktree: string): Promise<string> {
    return this.file(work, pathInWorktree).catch(() => '');
  }

  /** The one piece of work there is: for a test that added it through the app. */
  async theOnly(): Promise<Work> {
    const [work, ...others] = await this.api.listWork();
    if (!work || others.length > 0) {
      throw new Error(`Expected one piece of work, found ${others.length + (work ? 1 : 0)}.`);
    }
    return work;
  }

  /** Hands over and approves until the work is done. */
  async finish(work: Pick<Work, 'id'>): Promise<Work> {
    let current = await this.api.work(work.id);
    for (let moves = 0; moves < MOST_STEPS && current.state !== 'done'; moves += 1) {
      current = await this.move(current);
    }
    return current;
  }

  /** Walks the work to its end, and returns each step at which it waited on the human, in order. */
  async gatesUntilDone(work: Pick<Work, 'id'>): Promise<string[]> {
    const gates: string[] = [];
    let current = await this.api.work(work.id);
    for (let moves = 0; moves < MOST_STEPS && current.state !== 'done'; moves += 1) {
      if (current.state === 'waiting' && current.step) gates.push(current.step);
      current = await this.move(current);
    }
    return gates;
  }

  /** Walks the work to its end, and returns every step it was on, with its state there, in order. */
  async wayToDone(work: Pick<Work, 'id'>): Promise<Pick<Work, 'step' | 'state'>[]> {
    const way: Pick<Work, 'step' | 'state'>[] = [];
    let current = await this.api.work(work.id);
    for (let moves = 0; moves < MOST_STEPS && current.state !== 'done'; moves += 1) {
      way.push({ step: current.step, state: current.state });
      current = await this.move(current);
    }
    return way;
  }

  /** The state of each step of the work's current cycle, by the step's name. */
  async steps(work: Pick<Work, 'id'>): Promise<Record<string, StepState>> {
    const current = await this.api.work(work.id);
    return Object.fromEntries(current.steps.map((step) => [step.step, step.state]));
  }

  private async move(work: Work): Promise<Work> {
    switch (work.state) {
      case 'working':
        await this.agents.of(work).handsOver({ title: `${work.step}: handed over` });
        return this.api.work(work.id);
      case 'waiting':
        return this.api.approve(work.id);
      default:
        throw new Error(
          `"${work.title}" is ${work.state} at "${work.step}": it cannot be walked on.`,
        );
    }
  }
}
