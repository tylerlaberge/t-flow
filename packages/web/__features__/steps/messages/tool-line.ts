import type { Entry } from '@t-flow/contract';

export type ToolEntry = Extract<Entry, { kind: 'tool' }>;

/**
 * The line of a tool call as T-Flow writes it: `Bash pnpm lint`. `inside`: the number of the line of the call
 * that started the subagent which makes it.
 */
export function toolLine(
  seq: number,
  written: string,
  state: ToolEntry['state'],
  inside?: number,
): ToolEntry {
  const [tool = '', ...title] = written.split(' ');
  return {
    id: `line-${seq}`,
    seq,
    at: '2026-05-04T12:00:00.000Z',
    cycle: 1,
    stage: 'Develop',
    step: 'Implement',
    kind: 'tool',
    tool,
    title: title.join(' '),
    state,
    result: null,
    output: null,
    diff: null,
    parent: inside === undefined ? null : `line-${inside}`,
  };
}
