import { describe, expect, test } from 'vitest';
import { ClaudeLaunch } from '../../../src/agents/claude/claude-launch.js';
import { Permissions } from '../../../src/agents/claude/permissions.js';
import { ReportLine } from '../../../src/agents/claude/report-line.js';
import { TFlowTools } from '../../../src/agents/claude/t-flow-tools.js';
import { ToolLines } from '../../../src/agents/claude/tool-lines.js';
import { WorktreeBounds } from '../../../src/agents/claude/worktree-bounds.js';
import { RecordingListener } from '../../fakes/recording-listener.js';

const WORKTREE = '/worktrees/tf-bump-node-to-22';

/** What Claude Code is started with, for an agent whose work comes to this model. */
function optionsWith(
  model: string | null,
  session = { id: 'session-1', exists: false },
  heavy: { limit: number; commands: string[] } | null = null,
) {
  const listener = new RecordingListener();
  const line = new ReportLine();
  const launch = new ClaudeLaunch(
    { permissions: 'auto', readable: [], heavy },
    {
      work: 'work-1',
      title: 'Bump Node to 22',
      worktree: WORKTREE,
      model,
      usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
      introduction: { text: 'You take over this work.', holdsOutsideText: false },
    },
    new Permissions('auto', new ToolLines(WORKTREE), new WorktreeBounds(WORKTREE), listener, line),
  );
  return launch.options(session, new TFlowTools(listener, line));
}

describe('the plugins, skills and agents of an agent of T-Flow’s', () => {
  test('are the developer’s own and the project’s: T-Flow adds none', () => {
    const options = optionsWith(null);

    expect(options.settingSources).toEqual(['user', 'project', 'local']);
    expect(options).not.toHaveProperty('plugins');
  });
});

describe('the model Claude Code is started with', () => {
  test('is the one of the agent’s work', () => {
    expect(optionsWith('claude-haiku-5-5').model).toBe('claude-haiku-5-5');
  });

  test('is the same when an earlier session is picked up', () => {
    const options = optionsWith('claude-haiku-5-5', { id: 'session-1', exists: true });

    expect(options).toMatchObject({ resume: 'session-1', model: 'claude-haiku-5-5' });
  });

  test('is left to Claude Code when nobody named one', () => {
    expect(optionsWith(null)).not.toHaveProperty('model');
  });
});

describe('what Claude is told of heavy commands', () => {
  const session = { id: 'session-1', exists: false };

  test('is which they are and how many may run at once, so that it expects to wait', () => {
    const heavy = { limit: 3, commands: ['moon check', 'npm test'] };

    const { systemPrompt } = optionsWith(null, session, heavy);

    expect(systemPrompt).toMatchObject({
      append: expect.stringMatching(/`moon check`, `npm test`.*\b3\b.*at once/s),
    });
  });
});
