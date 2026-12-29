import type { EntryOf } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// Every other test drives a puppet agent. These few run T-Flow with a real Claude agent, to
// prove the parts a puppet cannot: that Claude is told its step, that its tools reach T-Flow,
// that its questions and permissions reach the human, and that it comes back after a crash.
//
// They cost a few cents and take minutes, so they run only when asked for: `npm run e2e:live`.
// They use the Claude login or the ANTHROPIC_API_KEY of the machine they run on.

test.use({ agentRuntime: 'claude', flows: 'live.yaml' });

/** How long a real agent may take over one step. */
const SLOW = { timeout: 240_000, intervals: [2_000] };

test.describe('a real agent', () => {
  test('does its step in its own worktree, and hands it over through T-Flow', async ({
    api,
    works,
  }) => {
    const work = await api.addWork({ description: 'Write a greeting' });

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');

    expect(await api.work(work.id)).toMatchObject({
      step: 'Check the file',
      handoff: { title: 'hello.txt written' },
    });
    expect((await works.file(work, 'hello.txt')).trim()).toBe('hello');
  });

  test('its session shows the tools it used, its handoff and what it cost', async ({ api }) => {
    const work = await api.addWork({ description: 'Write a greeting' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');

    const { entries } = await api.session(work.id);

    const tools = entries.filter((entry): entry is EntryOf<'tool'> => entry.kind === 'tool');
    expect(tools.some((tool) => tool.title.includes('hello.txt') && tool.state === 'done')).toBe(
      true,
    );
    expect(entries.some((entry) => entry.kind === 'handoff')).toBe(true);
    expect((await api.work(work.id)).usage.inputTokens).toBeGreaterThan(0);
  });

  test('says how full its context is, and how much of the Claude plan is used', async ({ api }) => {
    const work = await api.addWork({ description: 'Write a greeting' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');

    const { context } = await api.work(work.id);
    const { planUsage } = await api.project();

    expect(context?.tokens).toBeGreaterThan(0);
    expect(context?.window).toBeGreaterThanOrEqual(200_000);
    // Without a plan, on an API key, there are no limits to read: this test needs a plan.
    expect(planUsage?.fiveHour?.percent).toBeGreaterThanOrEqual(0);
    expect(planUsage?.week?.percent).toBeGreaterThanOrEqual(0);
  });

  test('is told the human’s note when a gate is approved, and acts on it', async ({
    api,
    works,
  }) => {
    const work = await api.addWork({ description: 'Write a greeting' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');

    await api.approve(work.id, 'The word is: marmalade');

    await expect.poll(async () => (await api.work(work.id)).step, SLOW).toBe('Check the note');
    expect(await works.file(work, 'hello.txt')).toContain('marmalade');
  });

  test('asks the human a question with answers to pick, and uses the answer', async ({
    api,
    works,
  }) => {
    const work = await api.addWork({ description: 'Pick a color', flow: 'ask' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('asking');
    const { question } = await api.work(work.id);

    await api.answer(work.id, { option: 'Blue' });

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
    expect(question?.options.map((option) => option.label)).toEqual(['Red', 'Blue']);
    expect(await works.file(work, 'color.txt')).toContain('Blue');
  });

  test('asks before it runs a command, and runs it once allowed', async ({ api, works }) => {
    const work = await api.addWork({ description: 'Run a command', flow: 'command' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('asking');
    const { question } = await api.work(work.id);

    await api.answer(work.id, { option: 'Allow once' });

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
    expect(question).toMatchObject({ kind: 'permission' });
    expect(question?.question).toContain('sleep 20');
    expect(await works.file(work, 'done.txt')).toContain('finished');
  });

  test('attaches a file as proof', async ({ api }) => {
    const work = await api.addWork({ description: 'Prove it', flow: 'proof' });

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');

    expect(await api.attachments(work.id)).toMatchObject([
      { name: 'proof.txt', by: 'agent', stage: 'Prove', caption: 'The proof' },
    ]);
  });
});

test.describe('a real agent, given a link', () => {
  test.use({ agentPermissions: 'auto' });

  test('reads it, names the work after what it says, and links what it is told to', async ({
    api,
  }) => {
    const work = await api.addWork({ link: 'https://example.com/', flow: 'linked' });
    expect(work.title).toBe('example.com');

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');

    const { title, links } = await api.work(work.id);
    expect(title).not.toBe('example.com');
    expect(links.map((link) => link.name)).toEqual(['example.com', 'PR #1', 'PR #2']);
  });
});

test.describe('a real agent, with a model picked for its work', () => {
  test('runs with that model, and not with the one of the settings', async ({ api }) => {
    const { default: ofTheSettings } = await api.models();

    const work = await api.addWork({
      description: 'Write a greeting',
      model: 'claude-sonnet-5-6',
    });

    await expect
      .poll(async () => (await api.work(work.id)).model.running, SLOW)
      .toBe('claude-sonnet-5-6');
    expect(ofTheSettings).not.toBe('claude-sonnet-5-6');
  });

  test('has models to pick from, which Claude Code offers this account', async ({ api }) => {
    const { models } = await api.models();

    expect(models.map((model) => model.id)).toContain('claude-haiku-5-5');
  });
});

test.describe('a real agent, when the server is killed', () => {
  test.use({ agentPermissions: 'bypass', allowBypass: true });

  test('waits to be resumed when it was in a command, then finishes its step', async ({
    api,
    works,
    server,
  }) => {
    const work = await api.addWork({ description: 'Run a command', flow: 'command' });
    await expect.poll(async () => (await api.work(work.id)).live, SLOW).toContain('sleep 20');

    await server.crashAndRestart();
    const interrupted = await api.work(work.id);
    await api.resume(work.id);

    expect(interrupted.state).toBe('interrupted');
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
    expect((await api.work(work.id)).handoff?.title).toBe('command run');
    expect(await works.file(work, 'done.txt')).toContain('finished');
  });

  test('still has its question after the restart, and goes on once it is answered', async ({
    api,
    works,
    server,
  }) => {
    const work = await api.addWork({ description: 'Pick a color', flow: 'ask' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('asking');

    await server.crashAndRestart();
    const restored = await api.work(work.id);
    await api.answer(work.id, { option: 'Red' });

    expect(restored).toMatchObject({ state: 'asking', question: { question: 'Which color?' } });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
    expect(await works.file(work, 'color.txt')).toContain('Red');
  });
});

test.describe('two real agents, with room for one heavy command', () => {
  test.use({ agentPermissions: 'auto', heavy: { limit: 1, commands: ['check all'] } });

  test('run theirs one after the other, and both finish', async ({ api, checks }) => {
    const first = await api.addWork({ description: 'Run a check', flow: 'check' });
    const second = await api.addWork({ description: 'Run another check', flow: 'check' });
    await expect
      .poll(async () => (await api.project()).heavy, SLOW)
      .toEqual({ limit: 1, running: 1, waiting: 1 });
    const [running] = checks.running();

    checks.end(running ?? '');
    await expect.poll(() => checks.started().length, SLOW).toBe(2);
    const [next] = checks.running();
    checks.end(next ?? '');

    for (const { id } of [first, second]) {
      await expect.poll(async () => (await api.work(id)).state, SLOW).toBe('waiting');
    }
    expect(next).not.toBe(running);
  });
});

test.describe('a real agent that waits for a command it left running', () => {
  test.use({ agentPermissions: 'auto', heavy: { limit: 1, commands: ['check all'] } });

  test('stays where it was paused when the command ends, and hands over once resumed', async ({
    api,
    checks,
  }) => {
    const work = await api.addWork({ description: 'Run a check', flow: 'check' });
    await expect.poll(() => checks.running().length, SLOW).toBe(1);
    await expect.poll(async () => (await api.work(work.id)).context, SLOW).not.toBeNull();
    await api.pause(work.id);

    checks.end(checks.running()[0] ?? '');
    await expect.poll(async () => (await api.project()).heavy?.running, SLOW).toBe(0);
    expect((await api.work(work.id)).state).toBe('paused');

    await api.resume(work.id);
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
  });
});

test.describe('a real agent, in auto mode', () => {
  test.use({ agentPermissions: 'auto' });

  test('runs a harmless command without asking the human, and finishes its step', async ({
    api,
    works,
  }) => {
    const work = await api.addWork({ description: 'Run a command', flow: 'command' });

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).not.toBe('working');

    const { entries } = await api.session(work.id);
    expect(entries.filter((entry) => entry.kind === 'question')).toEqual([]);
    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      handoff: { title: 'command run' },
    });
    expect(await works.file(work, 'done.txt')).toContain('finished');
  });

  test('still puts its own questions to the human', async ({ api, works }) => {
    const work = await api.addWork({ description: 'Pick a color', flow: 'ask' });
    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('asking');
    const { question } = await api.work(work.id);

    await api.answer(work.id, { option: 'Blue' });

    await expect.poll(async () => (await api.work(work.id)).state, SLOW).toBe('waiting');
    expect(question).toMatchObject({ kind: 'question', question: 'Which color?' });
    expect(await works.file(work, 'color.txt')).toContain('Blue');
  });
});

test.describe('a real agent that finishes the last step', () => {
  test.use({ agentLimit: 1 });

  test('makes room for the next one, and its worktree is taken back', async ({ api, project }) => {
    const first = await api.addWork({ description: 'Say hello', flow: 'finish' });
    const second = await api.addWork({ description: 'Say hello again', flow: 'finish' });

    for (const { id } of [first, second]) {
      await expect.poll(async () => (await api.work(id)).state, SLOW).toBe('done');
    }

    await expect.poll(() => project.worktrees()).toEqual([]);
  });
});

test.describe('a real Claude, asked for a flow', () => {
  test('writes one that T-Flow can run, from a description in three sentences', async ({ api }) => {
    test.setTimeout(SLOW.timeout);

    const draft = await api.draftFlow({
      description:
        'A bug fix. The agent reproduces the bug in a failing test, then fixes it. I look the fix over, and when I ask for changes the agent fixes it again.',
    });

    const steps = draft.flow.stages.flatMap((stage) => stage.steps);
    expect(steps.filter((step) => step.by === 'agent').length).toBeGreaterThanOrEqual(2);
    expect(steps.at(-1)?.by).toBe('human');
    expect(steps.every((step) => step.by === 'human' || step.guidance.length > 0)).toBe(true);
  });

  test('and what it wrote is added to the flows file, where work can follow it', async ({
    api,
  }) => {
    test.setTimeout(SLOW.timeout);
    const draft = await api.draftFlow({
      description:
        'A one-off task I describe in words. The agent does it and I confirm the result.',
    });

    const added = await api.addFlow(draft);

    const { flows, problem } = await api.flows();
    expect(problem).toBeNull();
    expect(flows.map((flow) => flow.id)).toContain(added.id);
    expect(added.input).toBe('description');
  });
});
