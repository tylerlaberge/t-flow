import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Restoration } from '../../../src/board/restoration.js';
import { WorkRepository } from '../../../src/board/work.repository.js';
import { Moves } from '../../../src/moves/moves.js';
import { Takeover } from '../../../src/project/takeover.js';
import { NewWork } from '../../../src/work/new-work.js';
import type { WorkRecord } from '../../../src/work/work-record.js';
import { twoStageFlow } from '../../fakes/flows.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { RecordingListener } from '../../fakes/recording-listener.js';
import { TickingClock } from '../../fakes/ticking-clock.js';
import { PoolByItself } from '../agents/pool.js';
import { Claude } from '../claude/claude.js';
import { says } from '../claude/messages.js';

// Which work the log is told that an error is about, by those who tell it.

Then(
  'the log of the agents is told that this is about {string}',
  async (world: TFlowWorld, work: string) => {
    // Nothing waits for the end of an agent, and so neither does the order to end it.
    await expect.poll(() => world.its(PoolByItself).loggedAbout).toEqual([work]);
  },
);

// What a Claude agent reports

class FailingListener extends RecordingListener {
  override async said(): Promise<void> {
    throw new Error('the disk is full');
  }
}

Given(
  'a Claude agent at work on {string}, and a T-Flow that fails at whatever it says',
  async (world: TFlowWorld, work: string) => {
    const claude = world.its(Claude);
    claude.assignment.work = work;
    await claude.startAgent(new FailingListener());
    await claude.does(() => claude.agent.instruct({ text: 'Go on.', holdsOutsideText: false }));
    expect(claude.logged).toEqual([]);
  },
);

When('the Claude agent says {string}', (world: TFlowWorld, text: string) =>
  world.its(Claude).tellsOf(says(text)),
);

Then(
  'the log is told {string}, about {string}',
  (world: TFlowWorld, message: string, work: string) => {
    const { logged, loggedAbout } = world.its(Claude);
    expect(logged).toEqual([message]);
    expect(loggedAbout).toEqual([work]);
  },
);

// Work that an earlier server left

/** What a server does first, where every move fails. */
class VainRestoration {
  readonly logged: { message: string; about: string }[] = [];
  readonly left: WorkRecord[] = [];

  leave(title: string, id: string): void {
    const order = {
      repository: 'switchyard',
      title,
      description: title,
      note: null,
      source: { kind: 'described' } as const,
      links: [],
      flow: twoStageFlow(),
      modelPicked: null,
    };
    const workspace = { branch: 'tf/left', worktree: '/worktrees/tf-left', baseCommit: 'a17fcaa' };
    const made = new NewWork(new NumberedIds(), new TickingClock()).record(order, workspace);
    this.left.push({ ...made, id, state: 'working' });
  }

  async run(): Promise<void> {
    const moves: Moves = Object.assign(Object.create(Moves.prototype), {
      make: async () => {
        throw new Error('the disk is full');
      },
    });
    const works: WorkRepository = Object.assign(Object.create(WorkRepository.prototype), {
      unfinished: () => this.left,
    });
    const takeover: Takeover = Object.create(Takeover.prototype);
    const restoration = new Restoration(
      moves,
      works,
      takeover,
      { lostIn: async () => new Map() },
      {
        error: (message: string, _cause?: unknown, work?: string) =>
          void this.logged.push({ message, about: work ?? '' }),
      },
    );
    const takeUp = await restoration.toTakeUp(['switchyard']);
    await takeUp();
  }
}

Given(
  'an earlier server left the work {string}, with the id {string}, and T-Flow fails at taking it up',
  (world: TFlowWorld, title: string, id: string) => {
    world.its(VainRestoration).leave(title, id);
  },
);

When('T-Flow takes up what was left', (world: TFlowWorld) => world.its(VainRestoration).run());

Then(
  'the log of that is told of these errors, in this order:',
  (world: TFlowWorld, table: DataTable) => {
    expect(world.its(VainRestoration).logged).toEqual(table.hashes());
  },
);
