import { expect, test } from '../../testers/fixtures.js';

// A piece of work carries attachments: files the human adds, and files its agent attaches as
// proof, such as a recording of the feature working. Each says who added it and at which stage.

test.describe('a file the human adds', () => {
  test('is kept with the work, with who added it and when in the flow', async ({
    api,
    works,
    samples,
  }) => {
    const work = await works.addAt('Write the tests first');

    const attached = await api.attach(work.id, samples.screenshot);

    expect(attached).toMatchObject({
      name: 'degraded-badge-sketch.png',
      mediaType: 'image/png',
      size: 70,
      by: 'you',
      stage: 'TDD',
      cycle: 1,
      caption: null,
    });
    expect((await api.work(work.id)).attachments).toBe(1);
  });

  test('comes back byte for byte, as the kind of file it is', async ({ api, works, samples }) => {
    const work = await works.add('Mark an endpoint degraded after 5 failures');
    const attached = await api.attach(work.id, samples.screenshot);

    const download = await api.download(attached);

    expect(download.status).toBe(200);
    expect(download.contentType).toBe('image/png');
    expect(download.bytes.equals(await samples.bytes(samples.screenshot))).toBe(true);
  });

  test('can be added to work in any state, even finished', async ({ api, works, samples }) => {
    const work = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));

    const attached = await api.attach(work.id, samples.log);

    expect(attached).toMatchObject({ name: 'vitest-dlq.log', by: 'you', stage: 'Merge' });
  });

  test('is refused for work that does not exist', async ({ api, samples }) => {
    await expect(api.attach('no-such-work', samples.log)).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});

test.describe('a file the agent attaches', () => {
  test('is copied from its worktree, with its caption', async ({ api, works, agents, samples }) => {
    const work = await works.addAt('Implement');
    const agent = agents.of(work);
    await agent.writes(
      'recordings/dlq-replay-selected.webm',
      await samples.bytes(samples.recording),
    );

    await agent.attaches(
      'recordings/dlq-replay-selected.webm',
      'Filters the queue to one endpoint, selects three dead letters and replays them.',
    );

    expect(await api.attachments(work.id)).toMatchObject([
      {
        name: 'dlq-replay-selected.webm',
        mediaType: 'video/webm',
        size: 6000,
        by: 'agent',
        stage: 'Develop',
        cycle: 1,
        caption: 'Filters the queue to one endpoint, selects three dead letters and replays them.',
      },
    ]);
  });

  test('is a copy: it stays as it was when the agent changes its own file', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    const agent = agents.of(work);
    await agent.writes('vitest.log', 'first run\n');
    const attached = await agent.attaches('vitest.log');

    await agent.writes('vitest.log', 'second run\n');

    expect((await api.download(attached)).bytes.toString()).toBe('first run\n');
  });

  test('a file outside its worktree is refused', async ({ works, agents }) => {
    const work = await works.addAt('Implement');

    const attaching = agents.of(work).attaches('../../switchyard/README.md');

    await expect(attaching).rejects.toMatchObject({ status: 400, code: 'outside_worktree' });
  });

  test('a file that is not there is refused', async ({ works, agents }) => {
    const work = await works.addAt('Implement');

    const attaching = agents.of(work).attaches('recordings/never-made.webm');

    await expect(attaching).rejects.toMatchObject({ status: 400, code: 'file_not_found' });
  });
});

test.describe('files handed over with a step', () => {
  test('are shown on the handoff and become attachments of the work', async ({
    api,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Run the code-review agent');
    const agent = agents.of(work);
    await agent.writes('review-findings.md', '# Findings\n\n1. Replays mint a new key.\n');
    await agent.writes('recordings/replay.webm', await samples.bytes(samples.recording));

    await agent.handsOver({
      title: 'Code review: 3 findings, 2 fixed',
      attachments: ['review-findings.md', 'recordings/replay.webm'],
    });

    const { handoff } = await api.work(work.id);
    expect(handoff?.attachments.map((attachment) => attachment.name)).toEqual([
      'review-findings.md',
      'replay.webm',
    ]);
    expect(await api.attachments(work.id)).toMatchObject([
      { name: 'review-findings.md', by: 'agent', stage: 'Review' },
      { name: 'replay.webm', by: 'agent', stage: 'Review' },
    ]);
  });

  test('a handoff that names a missing file is refused, and the step is not over', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');

    const handingOver = agents
      .of(work)
      .handsOver({ title: 'Implemented', attachments: ['recordings/never-made.webm'] });

    await expect(handingOver).rejects.toMatchObject({ status: 400, code: 'file_not_found' });
    expect(await api.work(work.id)).toMatchObject({ state: 'working', step: 'Implement' });
  });
});

test.describe('the attachments of a piece of work', () => {
  test('are listed oldest first, from both the human and the agent', async ({
    api,
    works,
    agents,
    samples,
  }) => {
    const sketch = await api.upload(samples.screenshot);
    const work = await api.addWork({
      description: 'Dead-letter queue: filter by endpoint and replay selected',
      attachments: [sketch.id],
    });
    await works.walkTo(work, 'Implement');
    await agents.of(work).writes('vitest.log', 'all green\n');
    await agents.of(work).attaches('vitest.log');
    await api.attach(work.id, samples.query);

    const attachments = await api.attachments(work.id);

    expect(
      attachments.map((attachment) => [attachment.name, attachment.by, attachment.stage]),
    ).toEqual([
      ['degraded-badge-sketch.png', 'you', null],
      ['vitest.log', 'agent', 'Develop'],
      ['failure-streak-query.sql', 'you', 'Develop'],
    ]);
  });

  test('carry the cycle they were added in', async ({ api, works, samples }) => {
    const work = await works.addAt('Approve the plan');
    await api.attach(work.id, samples.screenshot);
    await api.requestChanges(work.id, 'Use a token bucket.');

    await api.attach(work.id, samples.query);

    expect((await api.attachments(work.id)).map((attachment) => attachment.cycle)).toEqual([1, 2]);
  });

  test('a work with none has an empty list', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22');

    expect(await api.attachments(work.id)).toEqual([]);
    expect(work.attachments).toBe(0);
  });
});

test.describe('a recording, for the player', () => {
  test('can be fetched a range at a time', async ({ api, works, samples }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    const recording = await api.attach(work.id, samples.recording);
    const whole = await samples.bytes(samples.recording);

    const part = await api.download(recording, 'bytes=100-199');

    expect(part.status).toBe(206);
    expect(part.contentRange).toBe('bytes 100-199/6000');
    expect(part.bytes.equals(whole.subarray(100, 200))).toBe(true);
  });

  test('a range past its end is refused', async ({ api, works, samples }) => {
    const work = await works.add('Dead-letter queue: filter by endpoint and replay selected');
    const recording = await api.attach(work.id, samples.recording);

    const part = await api.download(recording, 'bytes=9000-9999');

    expect(part.status).toBe(416);
  });

  test('an attachment that does not exist is not found', async ({ api }) => {
    const download = await api.download({ url: '/api/attachments/no-such-attachment' });

    expect(download.status).toBe(404);
  });
});
