import { setTimeout as sleep } from 'node:timers/promises';
import type { CanUseTool, PermissionResult } from '@anthropic-ai/claude-agent-sdk';
import { describe, expect, test } from 'vitest';
import { Permissions } from '../../../src/agents/claude/permissions.js';
import { ReportLine } from '../../../src/agents/claude/report-line.js';
import { ToolLines } from '../../../src/agents/claude/tool-lines.js';
import { WorktreeBounds } from '../../../src/agents/claude/worktree-bounds.js';
import type { Permissions as Setting } from '../../../src/settings/settings.js';
import { RecordingListener } from '../../fakes/recording-listener.js';

const WORKTREE = '/worktrees/tf-rate-limit';
const COMMAND = { command: 'gh pr create --draft', description: 'Open a draft pull request' };
const EDIT = { file_path: `${WORKTREE}/src/limiter.ts`, old_string: 'a', new_string: 'b' };
const WRITE = { file_path: `${WORKTREE}/.github/workflows/ci.yml`, content: 'on: push\n' };

/** What Claude Code tells of why it asks. */
type Why = Pick<Parameters<CanUseTool>[2], 'decisionReason' | 'blockedPath'>;

/** An agent's permissions under a setting, with the human's side of it in the test's hands. */
function permissionsUnder(setting: Setting) {
  const listener = new RecordingListener();
  const line = new ReportLine();
  const permissions = new Permissions(
    setting,
    new ToolLines(WORKTREE),
    new WorktreeBounds(WORKTREE),
    listener,
    line,
  );
  const cutShort = new AbortController();
  let calls = 0;
  /** A tool call of the agent's: what Claude Code asks of it. The account has come to the call already. */
  const call = (
    tool: string,
    input: Record<string, unknown>,
    why: Why = {},
  ): Promise<PermissionResult | null> => {
    calls += 1;
    line.reach(`call-${calls}`);
    return permissions.decide(tool, input, {
      toolUseID: `call-${calls}`,
      requestId: `request-${calls}`,
      signal: cutShort.signal,
      ...why,
    });
  };
  /** The question the human is asked, once it is asked. */
  const asked = async () => {
    for (let waited = 0; listener.questions.length === 0 && waited < 50; waited += 1)
      await sleep(1);
    const question = listener.questions.at(-1);
    if (!question) throw new Error('The human was asked nothing.');
    return question;
  };
  return { permissions, listener, call, asked, cutShort };
}

describe('T-Flow’s own tools', () => {
  test('never ask, whatever the setting', async () => {
    const { call, listener } = permissionsUnder('ask');

    const decided = await call('mcp__t-flow__hand_over', { title: 'Plan written' });

    expect(decided?.behavior).toBe('allow');
    expect(listener.questions).toEqual([]);
  });
});

describe('under accept-edits', () => {
  test('an edit to a file of the worktree runs unasked', async () => {
    const { call, listener } = permissionsUnder('accept-edits');

    const decided = await call('Edit', EDIT);

    expect(decided?.behavior).toBe('allow');
    expect(listener.questions).toEqual([]);
  });

  test('an edit outside the worktree, or to git’s own files in it, asks', async () => {
    const outside = permissionsUnder('accept-edits');
    const inGit = permissionsUnder('accept-edits');

    void outside.call('Write', { file_path: '/etc/hosts', content: '' });
    void inGit.call('Write', { file_path: `${WORKTREE}/.git/config`, content: '' });

    expect((await outside.asked()).question).toBe('Write /etc/hosts');
    expect((await inGit.asked()).question).toBe('Write .git/config');
  });

  test('a command asks the human, naming what would run and what for', async () => {
    const { call, asked } = permissionsUnder('accept-edits');

    void call('Bash', COMMAND);

    expect(await asked()).toMatchObject({
      kind: 'permission',
      question: 'Bash gh pr create --draft',
      detail: 'Open a draft pull request',
      options: [{ label: 'Allow once' }, { label: 'Deny' }],
    });
  });
});

describe('under auto', () => {
  test('Claude Code runs in its own auto mode, with a person to answer what it cannot check', () => {
    const { permissions } = permissionsUnder('auto');

    expect(permissions.mode).toBe('auto');
    expect(permissions.leavesItToAutoMode).toBe(true);
  });

  test('a call that auto mode could not decide is put to the human', async () => {
    const { call, asked } = permissionsUnder('auto');

    void call('Bash', COMMAND);

    expect(await asked()).toMatchObject({
      kind: 'permission',
      question: 'Bash gh pr create --draft',
      options: [{ label: 'Allow once' }, { label: 'Deny' }],
    });
  });

  test('an edit is auto mode’s to decide, so one that reaches T-Flow is asked about too', async () => {
    const { call, asked } = permissionsUnder('auto');

    void call('Edit', EDIT);

    expect((await asked()).question).toBe('Edit src/limiter.ts');
  });
});

describe('under ask', () => {
  test('an edit to a file of the worktree asks too', async () => {
    const { call, asked } = permissionsUnder('ask');

    void call('Edit', EDIT);

    expect((await asked()).question).toBe('Edit src/limiter.ts');
  });
});

describe('the human’s answer to a permission', () => {
  test('Allow once lets the call run as it was made', async () => {
    const { permissions, call, asked } = permissionsUnder('ask');
    const deciding = call('Bash', COMMAND);

    permissions.answer(await asked(), { option: 'Allow once' });

    expect(await deciding).toEqual({ behavior: 'allow', updatedInput: COMMAND });
  });

  test('Deny, or words of their own, turn the call down with what they said', async () => {
    const { permissions, call, asked } = permissionsUnder('ask');
    const deciding = call('Bash', COMMAND);

    permissions.answer(await asked(), { text: 'Push the branch and I will open it.' });

    expect(await deciding).toEqual({
      behavior: 'deny',
      message: 'The human did not allow this. They said: Push the branch and I will open it.',
    });
  });

  test('never comes when the turn is cut short: the call is turned down', async () => {
    const { call, asked, cutShort } = permissionsUnder('ask');
    const deciding = call('Bash', COMMAND);
    await asked();

    cutShort.abort();

    expect(await deciding).toMatchObject({ behavior: 'deny' });
  });
});

describe('what a permission tells the human', () => {
  test('is what a write would write, beside its path', async () => {
    const { call, asked } = permissionsUnder('ask');

    void call('Write', WRITE);

    expect(await asked()).toMatchObject({
      question: 'Write .github/workflows/ci.yml',
      call: { removes: null, adds: { text: 'on: push\n', more: 0 }, rest: null },
    });
  });

  test('is why Claude Code asks, and the path that made it ask, when it says so', async () => {
    const { call, asked } = permissionsUnder('ask');

    void call('Bash', COMMAND, {
      decisionReason: 'Path is outside allowed working directories',
      blockedPath: '/etc/hosts',
    });

    expect((await asked()).call).toMatchObject({
      reason: 'Path is outside allowed working directories',
      blockedPath: '/etc/hosts',
    });
  });

  test('is no reason when Claude Code gives none', async () => {
    const { call, asked } = permissionsUnder('ask');

    void call('Bash', COMMAND);

    expect((await asked()).call).toMatchObject({ reason: null, blockedPath: null });
  });
});

// The server stopped while the human was asked. The next one knows the question as it was kept,
// and the agent, told that it was allowed, makes its call again.
describe('a permission allowed once after a restart', () => {
  /** The agent as the next server has it, once the human has allowed this call. */
  async function allowedAfterARestart(tool: string, input: Record<string, unknown>) {
    const before = permissionsUnder('ask');
    void before.call(tool, input);
    const question = await before.asked();
    const after = permissionsUnder('ask');
    const delivered = after.permissions.answer(question, { option: 'Allow once' });
    return { ...after, delivered };
  }

  test('reaches nobody who waits, and lets the same call through once', async () => {
    const { call, asked, listener, delivered } = await allowedAfterARestart('Write', WRITE);

    const again = await call('Write', WRITE);
    const askedForTheFirst = listener.questions.length;
    void call('Write', WRITE);

    expect(delivered).toBe(false);
    expect(again).toEqual({ behavior: 'allow', updatedInput: WRITE });
    expect(askedForTheFirst).toBe(0);
    expect((await asked()).question).toBe('Write .github/workflows/ci.yml');
  });

  test('is of that call alone: a write to the same path with other content is asked about', async () => {
    const { call, asked } = await allowedAfterARestart('Write', WRITE);

    void call('Write', { ...WRITE, content: 'on: push\njobs: { steal: {} }\n' });

    expect((await asked()).call?.adds?.text).toContain('steal');
  });

  test('is of everything the call was made with, and of its tool', async () => {
    const other = await allowedAfterARestart('Bash', COMMAND);
    const unsafe = await allowedAfterARestart('Bash', COMMAND);

    void other.call('mcp__shell__run', COMMAND);
    void unsafe.call('Bash', { ...COMMAND, dangerouslyDisableSandbox: true });

    expect((await other.asked()).question).toContain('mcp__shell__run');
    expect((await unsafe.asked()).question).toBe('Bash gh pr create --draft');
  });

  test('knows the call again when its fields come in another order', async () => {
    const { call, listener } = await allowedAfterARestart('Write', WRITE);

    const again = await call('Write', { content: WRITE.content, file_path: WRITE.file_path });

    expect(again?.behavior).toBe('allow');
    expect(listener.questions).toEqual([]);
  });

  test('is none when the human denied it', async () => {
    const before = permissionsUnder('ask');
    void before.call('Write', WRITE);
    const after = permissionsUnder('ask');
    after.permissions.answer(await before.asked(), { option: 'Deny' });

    void after.call('Write', WRITE);

    expect((await after.asked()).question).toBe('Write .github/workflows/ci.yml');
  });
});

describe('a question of the model’s own', () => {
  const QUESTIONS = {
    questions: [
      {
        question: 'Which color?',
        header: 'Color',
        multiSelect: false,
        options: [
          { label: 'Red', description: 'Write Red' },
          { label: 'Blue', description: 'Write Blue' },
        ],
      },
    ],
  };

  test('is put to the human with its options, and answered with their pick', async () => {
    const { permissions, call, asked } = permissionsUnder('bypass');
    const deciding = call('AskUserQuestion', QUESTIONS);

    const question = await asked();
    permissions.answer(question, { option: 'Blue' });

    expect(question).toMatchObject({
      kind: 'question',
      question: 'Which color?',
      options: [
        { label: 'Red', description: 'Write Red' },
        { label: 'Blue', description: 'Write Blue' },
      ],
    });
    expect(await deciding).toEqual({
      behavior: 'allow',
      updatedInput: { ...QUESTIONS, answers: { 'Which color?': 'Blue' } },
    });
  });
});
