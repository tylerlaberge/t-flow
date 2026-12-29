import type { RepositoryOnBoard } from '../../src/repositories/repository-on-board.js';
import { NewWork } from '../../src/work/new-work.js';
import type { WorkRecord } from '../../src/work/work-record.js';
import { twoStageFlow } from './flows.js';
import { NumberedIds } from './numbered-ids.js';
import type { OpenedBoard } from './opened-board.js';
import { TickingClock } from './ticking-clock.js';

let made = 0;

/** Puts a piece of work on the board, as an agent is at it in a worktree made for it now. */
export async function workIn(
  board: OpenedBoard,
  repository: RepositoryOnBoard,
  title: string,
  unusual: Partial<WorkRecord> = {},
): Promise<WorkRecord & { worktree: string }> {
  const workspace = await repository.tools.worktrees.make({ title, branch: null });
  const order = {
    repository: repository.id,
    title,
    description: title,
    note: null,
    source: { kind: 'described' } as const,
    links: [],
    flow: twoStageFlow(),
    modelPicked: null,
  };
  const work: WorkRecord = {
    ...new NewWork(new NumberedIds(), new TickingClock()).record(order, workspace),
    id: `work-${++made}`,
    state: 'working',
    agentReference: 'an agent',
    ...unusual,
  };
  board.works.insert(work);
  return { ...work, worktree: workspace.worktree };
}
