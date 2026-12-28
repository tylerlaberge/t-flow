import { describe, expect, test } from 'vitest';
import { AgentReports, type ReportParts } from '../../src/agents/agent-reports.js';
import { WorkBench } from '../work/work-bench.js';

/** What T-Flow takes in of the agent of a piece of work, whose repository is found to stand so. */
function reportsIn(bench: WorkBench, isReady: () => Promise<boolean>) {
  const parts = {
    moves: {
      make: async (decide: (move: unknown) => unknown) => decide({ work: () => bench.work }),
    },
    works: { find: () => bench.work.record },
    repositories: { isReady },
  };
  // Only these take part in an agent's failure.
  return new AgentReports(bench.work.id, parts as unknown as ReportParts);
}

describe('an agent that stops with an error', () => {
  test('has failed, where its repository is there', async () => {
    const bench = WorkBench.begun();

    await reportsIn(bench, async () => true).failed('EIO: i/o error');

    expect(bench.work.record).toMatchObject({ state: 'failed', failure: 'EIO: i/o error' });
  });

  // A disk is seen to be gone a few seconds after it was unplugged, and an agent may hit it before that.
  test('has not, where its disk was unplugged: its work goes on once that is back', async () => {
    const bench = WorkBench.begun();
    let asked = 0;

    await reportsIn(bench, async () => {
      asked += 1;
      return false;
    }).failed('EIO: i/o error');

    expect(asked).toBe(1);
    expect(bench.work.record).toMatchObject({ state: 'working', failure: null });
    bench.work.recover();
    expect(bench.told.at(-1)).toContain('restarted');
  });

  test('is told once its disk is back what it could not be told before', async () => {
    const bench = WorkBench.begun();
    const untold = { text: 'The human wrote: Mind the changelog.', holdsOutsideText: false };

    await reportsIn(bench, async () => false).failed('EIO: i/o error', untold);

    expect(bench.work.record).toMatchObject({ state: 'working', failure: null });
    bench.work.recover();
    expect(bench.told.at(-1)).toContain('Mind the changelog.');
  });
});
