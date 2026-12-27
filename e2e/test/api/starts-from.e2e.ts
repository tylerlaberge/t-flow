import { expect, test } from '../../testers/fixtures.js';

// A flow can say what its work starts from: a GitHub issue, a description in the human's own
// words, or either. It says so with `starts_from` in the flows file, and a flow that does not
// say takes either. Work of the other kind is refused.

test.use({ flows: 'sources.yaml' });

test.describe('what a flow starts from', () => {
  test('is an issue, a description, or either when the file does not say', async ({ api }) => {
    const { flows } = await api.flows();

    expect(flows.map((flow) => [flow.name, flow.startsFrom])).toEqual([
      ['From an issue', 'issue'],
      ['One-off task', 'description'],
      ['Anything', 'either'],
    ]);
  });

  test('any other word makes the file invalid, and the three it takes are named', async ({
    api,
    project,
  }) => {
    const file = await project.read('.t-flow/flows.yaml');

    await project.writeFlows(file.replace('starts_from: description', 'starts_from: ticket'));

    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
    const { problem } = await api.flows();
    expect(problem?.issues.join('\n')).toContain('flows.one-off.starts_from');
    expect(problem?.issues.join('\n')).toContain('issue, description or either');
  });
});

test.describe('a flow that starts from a description', () => {
  test('takes work described in words', async ({ api }) => {
    const work = await api.addWork({ description: 'Bump Node to 22', flow: 'one-off' });

    expect(work).toMatchObject({
      title: 'Bump Node to 22',
      source: { kind: 'described' },
      flow: { name: 'One-off task', startsFrom: 'description' },
    });
  });

  test('refuses an issue, and says what the flow starts from', async ({ api }) => {
    await expect(api.addWork({ issue: 412, flow: 'one-off' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining(
        '"One-off task" starts from a description, not from a GitHub issue.',
      ),
    });
  });

  test('a refused issue leaves nothing behind: no work, no branch, no worktree', async ({
    api,
    project,
  }) => {
    await api.addWork({ issue: 412, flow: 'one-off' }).catch(() => undefined);

    expect(await api.listWork()).toEqual([]);
    expect(await project.branches()).toEqual(['main']);
    expect(await project.worktrees()).toEqual([]);
  });
});

test.describe('a flow that starts from an issue', () => {
  test('takes work from an issue', async ({ api }) => {
    const work = await api.addWork({ issue: 412, flow: 'from-issue' });

    expect(work).toMatchObject({
      title: 'Rate-limit the events API per API key',
      source: { kind: 'issue', number: 412 },
      flow: { name: 'From an issue', startsFrom: 'issue' },
    });
  });

  test('refuses a description, and says what the flow starts from', async ({ api }) => {
    await expect(
      api.addWork({ description: 'Bump Node to 22', flow: 'from-issue' }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining(
        '"From an issue" starts from a GitHub issue, not from a description.',
      ),
    });
  });

  test('refuses a description just the same when it is the default flow and none is named', async ({
    api,
  }) => {
    await expect(api.addWork({ description: 'Bump Node to 22' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
  });
});

test.describe('a flow that does not say what it starts from', () => {
  test('takes work from an issue', async ({ api }) => {
    const work = await api.addWork({ issue: 412, flow: 'anything' });

    expect(work).toMatchObject({ source: { kind: 'issue', number: 412 } });
  });

  test('takes work described in words', async ({ api }) => {
    const work = await api.addWork({ description: 'Bump Node to 22', flow: 'anything' });

    expect(work).toMatchObject({ source: { kind: 'described' } });
  });
});
