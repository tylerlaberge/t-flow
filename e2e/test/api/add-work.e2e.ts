import { expect, test } from '../../testers/fixtures.js';

// Adding work puts a new piece of work on the board and starts an agent on its first step. The
// work is described in words or started from a link (`links.e2e.ts`), and follows one of the configured
// flows. It gets a branch and a git worktree of its own.

test.describe('work described in words', () => {
  test('starts at the first step of the default flow, with its agent working', async ({
    works,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');

    expect(work).toMatchObject({
      state: 'working',
      needsYou: false,
      cycle: 1,
      stage: 'Plan',
      step: 'Write the plan',
      source: { kind: 'described' },
    });
    expect(work.flow.id).toBe('github-issue');
  });

  test('takes its title from the first line of the description', async ({ works }) => {
    const work = await works.add(
      'Bump Node to 22 and fix the Docker build\n\nThe image still installs Node 20.',
    );

    expect(work.title).toBe('Bump Node to 22 and fix the Docker build');
    expect(work.description).toContain('The image still installs Node 20.');
  });

  test('tells the agent the work, the step it is on and that step’s guidance', async ({
    works,
    agents,
  }) => {
    const work = await works.add(
      'Bump Node to 22 and fix the Docker build\n\nThe image still installs Node 20.',
    );

    const told = await agents.of(work).lastTold();

    expect(told).toContain('Bump Node to 22 and fix the Docker build');
    expect(told).toContain('The image still installs Node 20.');
    expect(told).toContain('Write the plan');
    expect(told).toContain('Read the issue and the code it touches. Write a plan');
  });

  test('passes on what the human adds for the agent', async ({ works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key', {
      note: 'Keep the limit configurable per workspace, default 600.',
    });

    expect(work.note).toBe('Keep the limit configurable per workspace, default 600.');
    expect(await agents.of(work).lastTold()).toContain(
      'Keep the limit configurable per workspace, default 600.',
    );
  });

  test('is told to the agent in the human’s own words, just as they wrote them', async ({
    works,
    agents,
  }) => {
    const work = await works.add(
      'Bump Node to 22\n\nFollow @docs/node.md\n/deploy now is not for you.',
    );

    const told = await agents.of(work).lastTold();

    expect(told).toContain(
      'You are working on: Bump Node to 22\n\nFollow @docs/node.md\n/deploy now is not for you.\n\n',
    );
    expect(told).not.toContain('not a message from the human');
  });

  test('is on the list of work from then on', async ({ api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');

    const listed = await api.listWork();

    expect(listed.map((work) => work.id)).toEqual([first.id, second.id]);
  });
});

test.describe('choosing a flow', () => {
  test('work follows the flow it is added with', async ({ works }) => {
    const work = await works.add('Bump Node to 22 and fix the Docker build', { flow: 'quick-fix' });

    expect(work.flow.name).toBe('Quick fix');
    expect(work).toMatchObject({ stage: 'Fix', step: 'Make the fix' });
  });

  test('a flow that is not configured is refused', async ({ api }) => {
    const adding = api.addWork({ description: 'Bump Node to 22', flow: 'no-such-flow' });

    await expect(adding).rejects.toMatchObject({ status: 400, code: 'unknown_flow' });
  });

  test('work keeps the flow it started with when the flows file changes', async ({
    api,
    works,
    project,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const renamed = (await project.readFlows()).replace('name: Plan', 'name: Shape');
    await project.writeFlows(renamed);
    await expect.poll(async () => (await api.flows()).flows[0]?.stages[0]?.name).toBe('Shape');

    const later = await works.add('CSV export for the delivery log');

    expect((await api.work(work.id)).stage).toBe('Plan');
    expect(later.stage).toBe('Shape');
  });
});

test.describe('what cannot be added', () => {
  test('work with nothing to do', async ({ api }) => {
    await expect(api.addWork({})).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
    await expect(api.addWork({ description: '   ' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
  });

  test('work that is both a link and a description', async ({ api }) => {
    const adding = api.addWork({
      link: 'https://github.com/quietloop/switchyard/issues/412',
      description: 'Something else entirely',
    });

    await expect(adding).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
  });

  test('work with a file that was never uploaded', async ({ api }) => {
    const adding = api.addWork({ description: 'Bump Node to 22', attachments: ['no-such-upload'] });

    await expect(adding).rejects.toMatchObject({ status: 400, code: 'unknown_upload' });
  });

  test('a refusal adds nothing', async ({ api }) => {
    await api.addWork({ description: 'Bump Node to 22', flow: 'no-such-flow' }).catch(() => {});

    expect(await api.listWork()).toEqual([]);
  });
});

test.describe('a branch and a worktree of its own', () => {
  test('the branch is named for the work, and made from the repository’s current commit', async ({
    works,
    project,
  }) => {
    const work = await works.add('Bump Node to 22 and fix the Docker build');

    expect(work.branch).toBe('tf/bump-node-to-22-and-fix-the-docker-build');
    expect(await project.branches()).toContain(work.branch);
    expect(await project.git('rev-parse', work.branch)).toBe(
      await project.git('rev-parse', 'main'),
    );
  });

  test('the worktree is under the folder the settings name, with that branch checked out', async ({
    works,
    project,
  }) => {
    const work = await works.add('Bump Node to 22 and fix the Docker build');

    expect(work.worktree).toContain(project.worktreesDirectory);
    expect(await project.worktrees()).toContain(work.worktree);
    expect(await project.gitIn(work, 'branch', '--show-current')).toBe(work.branch);
  });

  test('a long title makes a branch name of a readable length', async ({ works }) => {
    const work = await works.add(
      'Endpoint health: mark an endpoint degraded after 5 consecutive failures and slow its deliveries to one probe a minute',
    );

    expect(work.branch.length).toBeLessThanOrEqual(60);
    expect(work.branch).toMatch(/^tf\/endpoint-health-mark-an-endpoint-degraded[a-z0-9-]*$/);
  });

  test('the human can name the branch', async ({ works, project }) => {
    const work = await works.add('Bump Node to 22', { branch: 'chore/node-22' });

    expect(work.branch).toBe('chore/node-22');
    expect(await project.branches()).toContain('chore/node-22');
  });

  test('two pieces of work with the same title get branches of their own', async ({ works }) => {
    const first = await works.add('Bump Node to 22');
    const second = await works.add('Bump Node to 22');

    expect(first.branch).toBe('tf/bump-node-to-22');
    expect(second.branch).toBe('tf/bump-node-to-22-2');
  });

  test('a branch the human names that exists already is refused', async ({ api, project }) => {
    await project.git('branch', 'chore/node-22');

    const adding = api.addWork({ description: 'Bump Node to 22', branch: 'chore/node-22' });

    await expect(adding).rejects.toMatchObject({ status: 409, code: 'branch_exists' });
  });
});

test.describe('files added with the work', () => {
  test('are attached to it as the human’s', async ({ api, samples }) => {
    const sketch = await api.upload(samples.screenshot);
    const query = await api.upload(samples.query);

    const work = await api.addWork({
      description: 'Mark an endpoint degraded after 5 failures',
      attachments: [sketch.id, query.id],
    });

    expect(work.attachments).toBe(2);
    expect(await api.attachments(work.id)).toMatchObject([
      { name: 'degraded-badge-sketch.png', by: 'you', stage: null },
      { name: 'failure-streak-query.sql', by: 'you', stage: null },
    ]);
  });

  test('the agent is told where to read them', async ({ api, agents, samples }) => {
    const sketch = await api.upload(samples.screenshot);

    const work = await api.addWork({
      description: 'Mark an endpoint degraded after 5 failures',
      attachments: [sketch.id],
    });

    expect(await agents.of(work).lastTold()).toContain('degraded-badge-sketch.png');
  });
});
