import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { Database } from '../../../src/store/database.js';

// Work whose flow an earlier T-Flow kept, with a line that a flow has no more.

/** What the board has of the work's flow, read and written while no server has it. */
function keepRepositories(file: string, work: string, repositories: string): void {
  const board = new Database(file);
  try {
    board.run(
      "UPDATE work SET flow = json_set(flow, '$.repositories', json(?)) WHERE id = ?",
      repositories,
      work,
    );
    const kept = board.first(
      "SELECT flow -> '$.repositories' AS kept FROM work WHERE id = ?",
      work,
    );
    expect(kept).toEqual({ kept: repositories });
  } finally {
    board.close();
  }
}

/** T-Flow is stopped for it. The {string} is JSON, as the board keeps it: `["switchyard"]`, or `null` for all. */
Given(
  'T-Flow is/was started anew, over a board where the repositories of that flow are kept as {string}',
  async (world: TFlowWorld, repositories: string) => {
    const { project, server } = await world.tFlow();
    await server.stop();
    keepRepositories(project.home.path('t-flow.db'), world.work.id, repositories);
    await server.start();
    expect(server.running).toBe(true);
  },
);

/** As the API tells of the work, to the app and to any other caller. */
Then('the flow of the work says nothing of repositories', async (world: TFlowWorld) => {
  expect((await world.workNow()).flow).not.toHaveProperty('repositories');
});
