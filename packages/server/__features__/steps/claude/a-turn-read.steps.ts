import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { AgentReport } from '../../../src/agents/claude/agent-report.js';
import { FailureWords } from '../../../src/agents/claude/failure-words.js';
import { MessageReader } from '../../../src/agents/claude/message-reader.js';
import { ToolLines } from '../../../src/agents/claude/tool-lines.js';
import { handOverTurn } from '../../fakes/recorded-messages.js';
import { TickingClock } from '../../fakes/ticking-clock.js';
import { turnEnds } from './messages.js';

// The recorded turn of a real agent, and what T-Flow reads out of its messages before anything is done with it.

const WORKTREE = '/worktrees/tf-write-a-greeting';

class ReadTurn {
  messages: SDKMessage[] = [];
  readonly reports: AgentReport[] = [];
  /** The ids of all calls that the agent made. */
  readonly calls: string[] = [];
  private readonly reader = new MessageReader(
    new ToolLines(WORKTREE),
    new FailureWords(),
    new TickingClock(),
  );

  read(messages: SDKMessage[]): void {
    for (const message of messages) {
      const { reports, calls } = this.reader.read(message);
      this.reports.push(...reports);
      this.calls.push(...calls);
    }
  }
}

const turn = (world: TFlowWorld) => world.its(ReadTurn);

Given('the messages with which Claude Code told of that turn', (world: TFlowWorld) => {
  turn(world).messages = handOverTurn();
});

/** They are those up to the command, and then the end of the turn: nothing came back of it. */
Given(
  'the turn failed with {string} while the command ran',
  (world: TFlowWorld, printed: string) => {
    const untilTheCommand = turn(world).messages.slice(0, 2);
    turn(world).messages = [...untilTheCommand, turnEnds([], { error: printed })];
  },
);

/** What the last message says of the model that ran, in the words that Claude Code has for it. */
Given(
  'Claude Code counted {int} tokens that were read anew, {int} that came from the cache, and {int} that were put in it',
  (world: TFlowWorld, anew: number, fromCache: number, toCache: number) => {
    expect(turn(world).messages.at(-1)).toMatchObject({
      type: 'result',
      modelUsage: {
        'claude-haiku-5-5': {
          inputTokens: anew,
          cacheReadInputTokens: fromCache,
          cacheCreationInputTokens: toCache,
        },
      },
    });
  },
);

When('T-Flow reads them', (world: TFlowWorld) => {
  turn(world).read(turn(world).messages);
});

When('T-Flow reads them until the agent has run its command', (world: TFlowWorld) => {
  const { messages, reports } = turn(world);
  for (const message of messages) {
    turn(world).read([message]);
    if (reports.some(({ kind }) => kind === 'tool-finished')) return;
  }
  throw new Error('The agent ran no command.');
});

/** All that is said of the end of a turn. `answered`: the messages of T-Flow's own that the turn was about. */
function howItEnded({ failure, limit, answered }: Extract<AgentReport, { kind: 'turn-ended' }>) {
  const reached = limit ? `the ${limit.which} limit` : 'no limit';
  return `${failure ?? 'no failure'}, ${reached}, ${answered.length} messages answered`;
}

/** What a report says, in words. What a turn spent is for steps of its own. */
function inWords(report: AgentReport, _nth: number, all: AgentReport[]): string[] {
  switch (report.kind) {
    case 'started':
      return ['the turn began', `the model ${report.model}`];
    case 'tool-started':
      return ['the agent made a call', `${report.call.tool} ${report.call.title}`];
    case 'tool-finished':
      return ['the call ended', report.call.result ?? ''];
    case 'tool-cut-off': {
      const made = all.find((one) => one.kind === 'tool-started' && one.call.call === report.call);
      if (made?.kind !== 'tool-started') throw new Error('A call was cut off that never began.');
      return ['the call was cut off', `${made.call.tool} ${made.call.title}`];
    }
    case 'thought':
      return ['the agent thought', report.text?.trim() ?? ''];
    case 'said':
      return ['the agent said', report.text];
    case 'turn-ended':
      return ['the turn ended', howItEnded(report)];
    default:
      return [report.kind, ''];
  }
}

Then(
  'it takes this out of them, and what the turn spent:',
  (world: TFlowWorld, table: DataTable) => {
    const { reports } = turn(world);
    expect(reports.some(({ kind }) => kind === 'spent')).toBe(true);
    expect(reports.filter(({ kind }) => kind !== 'spent').map(inWords)).toEqual(table.rows());
  },
);

Then('it knows of {int} calls that the agent made', (world: TFlowWorld, count: number) => {
  expect(new Set(turn(world).calls).size).toBe(count);
});

Then('only the call of the tool {string} is shown', (world: TFlowWorld, tool: string) => {
  const shown = turn(world).reports.flatMap((report) =>
    report.kind === 'tool-started' ? [report.call.tool] : [],
  );
  expect(shown).toEqual([tool]);
});

Then('the turn has not ended', (world: TFlowWorld) => {
  expect(turn(world).reports.map(({ kind }) => kind)).not.toContain('turn-ended');
});

const spent = (world: TFlowWorld) =>
  turn(world).reports.flatMap((report) => (report.kind === 'spent' ? [report.reading] : []));

Then(
  'a request to the model has read {int} tokens, and written {int}',
  (world: TFlowWorld, inputTokens: number, outputTokens: number) => {
    expect(spent(world)[0]).toMatchObject({ at: 'request', inputTokens, outputTokens });
  },
);

Then(
  'the turn has cost {int} tokens read, {int} written, and {float} dollars',
  (world: TFlowWorld, inputTokens: number, outputTokens: number, costUsd: number) => {
    const count = { inputTokens, outputTokens, costUsd };
    expect(spent(world).at(-1)).toEqual({ at: 'turn-end', count });
  },
);
