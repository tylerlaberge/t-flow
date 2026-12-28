import { expect, test } from '../../testers/fixtures.js';

// Every agent runs with a model. The human can pick one for a piece of work when adding it. A
// flow can name one for all of its work, and the settings one for every agent. The nearest to the
// work wins: the work's own, then its flow's, then the settings', and else the one Claude Code
// picks by itself. T-Flow says which model was asked for, and which one the agent runs with.
//
// The puppet agents of these tests know Opus 5.6, Sonnet 5.6, Haiku 5.5 and Opus 5.5. Left to
// themselves they run with Opus 5.6.

test.describe('the models there are to pick from', () => {
  test('are the ones Claude Code offers, each by its exact id, its short name and its name', async ({
    api,
  }) => {
    const { models } = await api.models();

    expect(models.map((model) => [model.id, model.alias, model.name])).toEqual([
      ['claude-opus-5-6', 'opus', 'Opus 5.6'],
      ['claude-sonnet-5-6', 'sonnet', 'Sonnet 5.6'],
      ['claude-haiku-5-5', 'haiku', 'Haiku 5.5'],
      ['claude-opus-5-5', null, 'Opus 5.5'],
    ]);
  });

  test('come with the default: the one Claude Code picks by itself', async ({ api }) => {
    expect((await api.models()).default).toBe('claude-opus-5-6');
  });

  test.describe('when the settings name a model', () => {
    test.use({ agentModel: 'claude-sonnet-5-6' });

    test('that one is the default', async ({ api }) => {
      expect((await api.models()).default).toBe('claude-sonnet-5-6');
    });
  });
});

test.describe('work added with no model named', () => {
  test('runs with the one Claude Code picks, and says that nobody asked for it', async ({
    api,
    works,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');

    expect((await api.work(work.id)).model).toEqual({
      asked: null,
      askedBy: null,
      running: 'claude-opus-5-6',
    });
  });
});

test.describe('work added with a model', () => {
  test('runs with that model', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    expect((await api.work(work.id)).model).toEqual({
      asked: 'claude-haiku-5-5',
      askedBy: 'you',
      running: 'claude-haiku-5-5',
    });
  });

  test('can name it by its short name', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22', { model: 'haiku' });

    expect((await api.work(work.id)).model).toEqual({
      asked: 'haiku',
      askedBy: 'you',
      running: 'claude-haiku-5-5',
    });
  });

  test('changes the model of no other work: two agents run with two models at once', async ({
    api,
    works,
  }) => {
    const small = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });
    const large = await works.add('Move signing secrets to the vault');

    expect((await api.work(small.id)).model).toMatchObject({ running: 'claude-haiku-5-5' });
    expect((await api.work(large.id)).model).toMatchObject({ running: 'claude-opus-5-6' });
  });

  test('keeps it for every step, after a gate and after a request for changes', async ({
    api,
    works,
  }) => {
    const work = await works.addAt('Review the tests', { model: 'claude-haiku-5-5' });

    const sentBack = await api.requestChanges(work.id, 'Bump it in the image too.');

    expect(sentBack).toMatchObject({ cycle: 2, step: 'Write the plan' });
    expect((await api.work(work.id)).model).toMatchObject({ running: 'claude-haiku-5-5' });
  });

  test('still says which model did the work once it is done', async ({ works }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    const done = await works.finish(work);

    expect(done).toMatchObject({ state: 'done', model: { running: 'claude-haiku-5-5' } });
  });
});

test.describe('a model that cannot be a model’s name', () => {
  test('is refused when it is empty, and nothing is added', async ({ api, project }) => {
    await expect(
      api.addWork({ description: 'Bump Node to 22', model: '  ' }),
    ).rejects.toMatchObject({ status: 400, code: 'invalid_input' });

    expect(await api.listWork()).toEqual([]);
    expect(await project.worktrees()).toEqual([]);
  });

  test('is refused when it holds a space', async ({ api }) => {
    await expect(
      api.addWork({ description: 'Bump Node to 22', model: 'the fast one' }),
    ).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
  });
});

test.describe('a model that is not on the list', () => {
  test('is passed on as it is written: Claude Code may know more than it lists', async ({
    api,
    works,
  }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-next-9' });

    expect((await api.work(work.id)).model).toMatchObject({
      asked: 'claude-next-9',
      running: 'claude-next-9',
    });
  });
});

test.describe('a flow that names a model', () => {
  test.use({ flows: 'models.yaml' });

  test('says so, and one that names none says that', async ({ api }) => {
    const { flows } = await api.flows();

    expect(flows.map((flow) => [flow.name, flow.model])).toEqual([
      ['Feature', null],
      ['Chore', 'haiku'],
    ]);
  });

  test('has its work run with it', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22', { flow: 'chore' });

    expect((await api.work(work.id)).model).toEqual({
      asked: 'haiku',
      askedBy: 'flow',
      running: 'claude-haiku-5-5',
    });
  });

  test('gives way to a model picked for the work', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22', { flow: 'chore', model: 'claude-sonnet-5-6' });

    expect((await api.work(work.id)).model).toEqual({
      asked: 'claude-sonnet-5-6',
      askedBy: 'you',
      running: 'claude-sonnet-5-6',
    });
  });

  test('changes nothing for work already added when the file changes', async ({
    api,
    works,
    project,
  }) => {
    const before = await works.add('Bump Node to 22', { flow: 'chore' });
    const file = await project.read('.t-flow/flows.yaml');

    await project.writeFlows(file.replace('model: haiku', 'model: sonnet'));

    await expect.poll(async () => (await api.flows()).flows[1]?.model).toBe('sonnet');
    const after = await works.add('Tidy the changelog', { flow: 'chore' });
    expect((await api.work(before.id)).model).toMatchObject({ running: 'claude-haiku-5-5' });
    expect((await api.work(after.id)).model).toMatchObject({ running: 'claude-sonnet-5-6' });
  });

  test('makes the file invalid when the name is left empty, and the problem says where', async ({
    api,
    project,
  }) => {
    const file = await project.read('.t-flow/flows.yaml');

    await project.writeFlows(file.replace('model: haiku', "model: ''"));

    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
    expect((await api.flows()).problem?.issues.join('\n')).toContain('flows.chore.model');
  });
});

test.describe('settings that name a model', () => {
  test.use({ agentModel: 'claude-sonnet-5-6' });

  test('are used for work when neither it nor its flow names one', async ({ api, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    expect((await api.work(work.id)).model).toEqual({
      asked: 'claude-sonnet-5-6',
      askedBy: 'settings',
      running: 'claude-sonnet-5-6',
    });
  });

  test('give way to a model picked for the work', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-opus-5-6' });

    expect((await api.work(work.id)).model).toMatchObject({
      askedBy: 'you',
      running: 'claude-opus-5-6',
    });
  });
});

test.describe('settings and a flow that both name a model', () => {
  test.use({ agentModel: 'claude-sonnet-5-6', flows: 'models.yaml' });

  test('give the work its flow’s', async ({ api, works }) => {
    const work = await works.add('Bump Node to 22', { flow: 'chore' });

    expect((await api.work(work.id)).model).toMatchObject({
      askedBy: 'flow',
      running: 'claude-haiku-5-5',
    });
  });
});

test.describe('the model an agent runs with', () => {
  test('is what the agent says, even when another was asked for', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-opus-5-6' });

    await agents.of(work).runsWith('claude-sonnet-5-6');

    expect((await api.work(work.id)).model).toEqual({
      asked: 'claude-opus-5-6',
      askedBy: 'you',
      running: 'claude-sonnet-5-6',
    });
  });
});

test.describe('queued work', () => {
  test.use({ agentLimit: 1 });

  test('says which model was asked for, and that none runs yet', async ({ works }) => {
    await works.add('Rate-limit the events API per API key');

    const queued = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    expect(queued).toMatchObject({
      state: 'queued',
      model: { asked: 'claude-haiku-5-5', askedBy: 'you', running: null },
    });
  });

  test('runs with that model once an agent is free', async ({ api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const queued = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    await works.walkTo(first, 'Approve the plan');

    expect(await api.work(queued.id)).toMatchObject({
      state: 'working',
      model: { running: 'claude-haiku-5-5' },
    });
  });
});

test.describe('after the server is killed and started again', () => {
  test('an agent goes on with the model picked for its work', async ({
    api,
    works,
    agents,
    server,
  }) => {
    const work = await works.add('Bump Node to 22', { model: 'claude-haiku-5-5' });

    await server.crashAndRestart();

    await agents.of(work).says('Carrying on.');
    expect((await api.work(work.id)).model).toEqual({
      asked: 'claude-haiku-5-5',
      askedBy: 'you',
      running: 'claude-haiku-5-5',
    });
  });

  test.describe('on a flow that names a model', () => {
    test.use({ flows: 'models.yaml' });

    test('an agent goes on with the model of its flow', async ({ api, works, agents, server }) => {
      const work = await works.add('Bump Node to 22', { flow: 'chore' });

      await server.crashAndRestart();

      await agents.of(work).says('Carrying on.');
      expect((await api.work(work.id)).model).toMatchObject({
        askedBy: 'flow',
        running: 'claude-haiku-5-5',
      });
    });
  });
});
