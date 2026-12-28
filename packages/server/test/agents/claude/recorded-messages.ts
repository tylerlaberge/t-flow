import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ModelInfo, SDKMessage } from '@anthropic-ai/claude-agent-sdk';

// What the tests read the reader with: one turn recorded from Claude Code as it sent it, and
// shorter exchanges written by hand in the shape Claude Code sends them.

const folder = join(import.meta.dirname, 'recorded');

/** One whole turn recorded from a real agent: it writes a file with a command, thinks, and hands over. */
export function handOverTurn(): SDKMessage[] {
  return JSON.parse(readFileSync(join(folder, 'hand-over-turn.json'), 'utf8'));
}

/** Some of the models Claude Code offered a real account, as it listed them. */
export function offeredModels(): ModelInfo[] {
  return JSON.parse(readFileSync(join(folder, 'models.json'), 'utf8'));
}

/** One limit of a plan, as Claude Code tells it. */
interface ToldLimit {
  utilization: number | null;
  resets_at: string | null;
}

/** How much of a plan's limits is used, in the shape Claude Code answers it. */
export function planUsageAnswer(): {
  rate_limits_available: boolean;
  rate_limits: { five_hour: ToldLimit; seven_day: ToldLimit };
} {
  return JSON.parse(readFileSync(join(folder, 'plan-usage.json'), 'utf8'));
}

/** A shorter exchange written by hand, in the shape Claude Code sends it, by its name. */
export function recorded(
  name: 'edit' | 'failedCommand' | 'subagent' | 'todos' | 'notSignedIn',
): SDKMessage[] {
  return JSON.parse(readFileSync(join(folder, 'edits-and-errors.json'), 'utf8'))[name];
}
