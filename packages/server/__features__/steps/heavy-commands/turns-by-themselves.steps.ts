import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { HeavyTurns, type Turn } from '../../../src/heavy/heavy-turns.js';

// Whose turn it is to run a heavy command, by itself: each piece of work asks for one, by its name.

/** The turns of a scenario, with room for one, and all that they said to whoever listens. */
class Turns {
  private readonly turns = new HeavyTurns({ limit: 1, commands: ['npm test'] });
  private readonly asked = new Map<string, Turn>();
  readonly begun: string[] = [];
  /** The work that was told of, each time that something moved. */
  readonly told: string[][] = [];

  follow(): void {
    this.turns.follow((works) => this.told.push(works));
  }

  ask(work: string): void {
    this.asked.set(
      work,
      this.turns.ask(work, 'npm test', () => this.begun.push(work)),
    );
  }

  of(work: string): Turn {
    const turn = this.asked.get(work);
    if (!turn) throw new Error(`No command of "${work}" asked for a turn.`);
    return turn;
  }

  stop(): void {
    this.turns.close();
  }

  get count() {
    return this.turns.count;
  }
}

Given('a heavy command of {string} asked/asks for its turn', (world: TFlowWorld, work: string) => {
  world.its(Turns).ask(work);
});

Given('somebody listens to which work has heavy commands that move', (world: TFlowWorld) => {
  world.its(Turns).follow();
});

Given('T-Flow is about to stop, and gives no more turns', (world: TFlowWorld) => {
  world.its(Turns).stop();
});

When('the command of {string} ends', (world: TFlowWorld, work: string) => {
  world.its(Turns).of(work).leave();
});

When(
  'it is said twice that the command of {string} has ended',
  (world: TFlowWorld, work: string) => {
    const turn = world.its(Turns).of(work);
    turn.leave();
    turn.leave();
  },
);

Then('these had their turn, in this order:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(Turns).begun).toEqual(table.raw().flat());
});

Then(
  '{int} command(s) still run(s), and {int} wait(s)',
  (world: TFlowWorld, running: number, waiting: number) => {
    expect(world.its(Turns).count).toEqual({ limit: 1, running, waiting });
  },
);

Then('the command of {string} still waits', (world: TFlowWorld, work: string) => {
  expect(world.its(Turns).of(work).isWaiting).toBe(true);
});

/** One row for each time. */
Then('they are told of this work, time after time:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(Turns).told.map((works) => works.join(', '))).toEqual(table.raw().flat());
});
