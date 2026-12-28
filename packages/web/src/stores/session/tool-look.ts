import type { ToolState } from '@t-flow/contract';

/** The icons a tool call can wear. */
export type ToolIcon = 'terminal' | 'file' | 'edit' | 'search' | 'subagent' | 'todo';

/** The icon of each tool Claude Code names. A tool not listed here wears the terminal's. */
const ICONS: Record<string, ToolIcon> = {
  Bash: 'terminal',
  Read: 'file',
  Edit: 'edit',
  Write: 'edit',
  NotebookEdit: 'edit',
  Grep: 'search',
  Glob: 'search',
  WebSearch: 'search',
  Agent: 'subagent',
  Task: 'subagent',
  TodoWrite: 'todo',
};

export function toolIcon(tool: string): ToolIcon {
  return ICONS[tool] ?? 'terminal';
}

/** What a tool call's line says of its outcome, and the class that tones it. */
export function toolOutcome(
  state: ToolState,
  result: string | null,
): { text: string; tone: string } {
  switch (state) {
    case 'running':
      return { text: 'running', tone: '' };
    case 'done':
      return { text: result ?? '', tone: '' };
    case 'failed':
      return { text: result ?? 'failed', tone: 'is-fail' };
    case 'interrupted':
      return { text: 'interrupted', tone: 'is-fail' };
    default:
      return state satisfies never;
  }
}
