import type { EntryOf } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// Everything T-Flow knows is saved as it happens. The server can be stopped, or killed as a
// crash or a power cut would, and started again: every piece of work is where it was, and every
// agent picks up where it left off. The one thing T-Flow does not do unasked is run a command
// again that was cut off half-way.

test.describe('after the server is killed and started again', () => {
  test('work waiting at a gate is still there, with what was handed over', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver({
      title: 'Plan: rate-limit the events API per API key',
      summary: '## Goal\n\nHold `POST /v1/events` to 600 requests a minute per API key.',
    });

    await server.crashAndRestart();

    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      needsYou: true,
      step: 'Approve the plan',
      resumed: false,
      handoff: {
        title: 'Plan: rate-limit the events API per API key',
        summary: '## Goal\n\nHold `POST /v1/events` to 600 requests a minute per API key.',
      },
    });
  });

  test('a gate that was open can be approved, and the work goes on', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Approve the plan');

    await server.crashAndRestart();
    const approved = await api.approve(work.id);

    expect(approved).toMatchObject({ state: 'working', step: 'Write the tests first' });
    await agents.of(work).says('Tests first.');
  });

  test('an agent that was working picks its step up again by itself', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).says('Implementing against the approved tests.');

    await server.crashAndRestart();

    expect(await api.work(work.id)).toMatchObject({
      state: 'working',
      needsYou: false,
      step: 'Implement',
      resumed: true,
    });
    await agents.of(work).says('Carrying on with the replay service.');
  });

  test('and is told that the server restarted, and which step it was on', async ({
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');

    await server.crashAndRestart();

    const told = await agents.of(work).lastTold();
    expect(told).toContain('restarted');
    expect(told).toContain('Implement');
  });

  test('the restart is marked in the transcript', async ({ api, works, server }) => {
    const work = await works.addAt('Implement');

    await server.crashAndRestart();

    const markers = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'marker'> => entry.kind === 'marker')
      .map((entry) => entry.marker);
    expect(markers.at(-1)).toBe('server-restarted');
  });

  test('the transcript is whole: nothing written before the crash is lost', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    const agent = agents.of(work);
    await agent.says('Implementing against the approved tests.');
    await agent.runs({ tool: 'Edit', title: 'src/dlq/replay.service.ts' }, { result: '+7 −3' });
    const before = (await api.session(work.id)).entries;

    await server.crashAndRestart();

    const after = (await api.session(work.id)).entries;
    expect(after.slice(0, before.length)).toEqual(before);
  });
});

test.describe('an agent that was in the middle of a command', () => {
  test('waits for the human: the command is not run again unasked', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });

    await server.crashAndRestart();

    const interrupted = await api.work(work.id);
    expect(interrupted).toMatchObject({ state: 'interrupted', needsYou: true, step: 'Implement' });
    expect(interrupted.live).toContain('docker build -t switchyard:dev .');
    expect((await works.steps(work)).Implement).toBe('interrupted');
  });

  test('its command is shown as cut off', async ({ api, works, agents, server }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });

    await server.crashAndRestart();

    const call = (await api.session(work.id)).entries
      .filter((entry): entry is EntryOf<'tool'> => entry.kind === 'tool')
      .at(-1);
    expect(call).toMatchObject({ title: 'docker build -t switchyard:dev .', state: 'interrupted' });
  });

  test('goes on once the human resumes it', async ({ api, works, agents, server }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });
    await server.crashAndRestart();

    const resumed = await api.resume(work.id);

    expect(resumed).toMatchObject({ state: 'working', step: 'Implement', resumed: true });
    expect(await agents.of(work).lastTold()).toContain('docker build -t switchyard:dev .');
  });

  test('holds no place among the running agents while it waits', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });

    await server.crashAndRestart();

    expect((await api.project()).agents.running).toBe(0);
  });
});

test.describe('what else survives', () => {
  test('a question still waits for its answer, and can be answered', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).asks('Fix it here, or as a follow-up?', ['Fix it here', 'Follow-up']);

    await server.crashAndRestart();
    const waiting = await api.work(work.id);
    const answered = await api.answer(work.id, { option: 'Follow-up' });

    expect(waiting).toMatchObject({
      state: 'asking',
      question: { question: 'Fix it here, or as a follow-up?' },
    });
    expect(answered.state).toBe('working');
  });

  test('paused work stays paused, and failed work stays failed with its error', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const paused = await works.addAt('Implement');
    await api.pause(paused.id);
    const failed = await works.add('CSV export for the delivery log');
    await agents.of(failed).fails('API error 529: overloaded.');

    await server.crashAndRestart();

    expect((await api.work(paused.id)).state).toBe('paused');
    expect(await api.work(failed.id)).toMatchObject({
      state: 'failed',
      failure: 'API error 529: overloaded.',
    });
  });

  test('finished work stays finished', async ({ api, works, server }) => {
    const work = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));

    await server.crashAndRestart();

    expect((await api.work(work.id)).state).toBe('done');
  });

  test('a message that was queued is still queued, and is read in its turn', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await api.pause(work.id);
    await api.say(work.id, 'Cap a single replay at 500 deliveries.');

    await server.crashAndRestart();
    const queued = (await api.session(work.id)).queued;
    await api.resume(work.id);

    expect(queued).toMatchObject([{ text: 'Cap a single replay at 500 deliveries.' }]);
    expect(await agents.of(work).heard()).toEqual(['Cap a single replay at 500 deliveries.']);
  });

  test('the cycle, the history and every handoff', async ({ api, works, server }) => {
    const work = await works.addAt('Review the tests');
    await api.requestChanges(work.id, 'Replays must keep their key.');
    const before = {
      history: await api.history(work.id),
      handoffs: await api.handoffs(work.id),
    };

    await server.crashAndRestart();

    expect((await api.work(work.id)).cycle).toBe(2);
    expect(await api.history(work.id)).toEqual(before.history);
    expect(await api.handoffs(work.id)).toEqual(before.handoffs);
  });

  test('attachments, bytes and all', async ({ api, works, samples, server }) => {
    const work = await works.addAt('Implement');
    const recording = await api.attach(work.id, samples.recording);

    await server.crashAndRestart();

    const download = await api.download(recording);
    expect(await api.attachments(work.id)).toMatchObject([{ name: 'dlq-replay-selected.webm' }]);
    expect(download.bytes.equals(await samples.bytes(samples.recording))).toBe(true);
  });

  test('each piece of work keeps its worktree and its branch', async ({
    api,
    works,
    project,
    server,
  }) => {
    const work = await works.addAt('Implement');

    await server.crashAndRestart();

    expect((await api.work(work.id)).worktree).toBe(work.worktree);
    expect(await project.worktrees()).toEqual([work.worktree]);
  });
});

test.describe('the queue, after a restart', () => {
  test.use({ agentLimit: 1 });

  test('keeps its order', async ({ api, works, server }) => {
    await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    const third = await works.add('Endpoint settings: validate the URL');

    await server.crashAndRestart();

    expect((await api.work(second.id)).queuePosition).toBe(1);
    expect((await api.work(third.id)).queuePosition).toBe(2);
  });

  test('agents that were working come back before queued work starts', async ({
    api,
    works,
    server,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');

    await server.crashAndRestart();

    expect((await api.work(first.id)).state).toBe('working');
    expect((await api.work(second.id)).state).toBe('queued');
  });
});

test.describe('what the project says it restored', () => {
  test('how many agents it resumed, how many wait on the human, how many gates are open', async ({
    api,
    works,
    agents,
    server,
  }) => {
    await works.addAt('Approve the plan');
    await works.addAt('Implement');
    const midCommand = await works.addAt('Implement');
    await agents.of(midCommand).starts({ tool: 'Bash', title: 'pnpm vitest run' });

    await server.crashAndRestart();

    expect((await api.project()).restored).toEqual({ resumed: 1, waitingOnYou: 1, gatesOpen: 1 });
  });

  test('nothing, on a first start', async ({ api }) => {
    expect((await api.project()).restored).toBeNull();
  });

  test('nothing, when there was no work to restore', async ({ api, server }) => {
    await server.crashAndRestart();

    expect((await api.project()).restored).toBeNull();
  });
});

test.describe('after a clean stop and start', () => {
  test('work is restored just as after a crash', async ({ api, works, agents, server }) => {
    const atGate = await works.addAt('Approve the plan');
    const working = await works.addAt('Implement');
    await agents.of(working).says('Implementing.');

    await server.restart();

    expect((await api.work(atGate.id)).state).toBe('waiting');
    expect(await api.work(working.id)).toMatchObject({ state: 'working', resumed: true });
  });

  test('a clean stop cuts a running command off as a crash does', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });

    await server.restart();

    expect((await api.work(work.id)).state).toBe('interrupted');
  });
});
