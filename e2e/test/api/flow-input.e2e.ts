import { expect, test } from '../../testers/fixtures.js';

// Each flow names what its work is given as: a GitHub issue, or a description in the human's
// own words. It says so with `input` in the flows file. A flow that names no input takes a
// description. Work given as the other kind is refused.

test.use({ flows: 'inputs.yaml' });

test.describe('what a flow takes', () => {
  test('is a GitHub issue or a description, and a description when the file does not say', async ({
    api,
  }) => {
    const { flows } = await api.flows();

    expect(flows.map((flow) => [flow.name, flow.input])).toEqual([
      ['From an issue', 'issue'],
      ['One-off task', 'description'],
      ['Chore', 'description'],
    ]);
  });

  test('any other word makes the file invalid, and the two it takes are named', async ({
    api,
    project,
  }) => {
    const file = await project.read('.t-flow/flows.yaml');

    await project.writeFlows(file.replace('input: description', 'input: ticket'));

    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
    const { problem } = await api.flows();
    expect(problem?.issues.join('\n')).toContain('flows.one-off.input');
    expect(problem?.issues.join('\n')).toContain('issue or description');
  });

  test('work keeps the input of its flow as it was when the work was added', async ({
    api,
    project,
  }) => {
    const work = await api.addWork({ description: 'Bump Node to 22', flow: 'one-off' });
    const file = await project.read('.t-flow/flows.yaml');

    await project.writeFlows(file.replace('input: description', 'input: issue'));

    await expect.poll(async () => (await api.flows()).flows[1]?.input).toBe('issue');
    expect((await api.work(work.id)).flow.input).toBe('description');
  });
});

test.describe('a flow that takes a description', () => {
  test('takes work described in words', async ({ api }) => {
    const work = await api.addWork({ description: 'Bump Node to 22', flow: 'one-off' });

    expect(work).toMatchObject({
      title: 'Bump Node to 22',
      source: { kind: 'described' },
      flow: { name: 'One-off task', input: 'description' },
    });
  });

  test('refuses an issue, and says what the flow takes', async ({ api }) => {
    await expect(api.addWork({ issue: 412, flow: 'one-off' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining('"One-off task" takes a description, not a GitHub issue.'),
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

test.describe('a flow that takes a GitHub issue', () => {
  test('takes work from an issue', async ({ api }) => {
    const work = await api.addWork({ issue: 412, flow: 'from-issue' });

    expect(work).toMatchObject({
      title: 'Rate-limit the events API per API key',
      source: { kind: 'issue', number: 412 },
      flow: { name: 'From an issue', input: 'issue' },
    });
  });

  test('refuses a description, and says what the flow takes', async ({ api }) => {
    await expect(
      api.addWork({ description: 'Bump Node to 22', flow: 'from-issue' }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining('"From an issue" takes a GitHub issue, not a description.'),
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

test.describe('a flow that names no input', () => {
  test('takes work described in words', async ({ api }) => {
    const work = await api.addWork({ description: 'Tidy the changelog', flow: 'chore' });

    expect(work).toMatchObject({ source: { kind: 'described' }, flow: { name: 'Chore' } });
  });

  test('refuses an issue', async ({ api }) => {
    await expect(api.addWork({ issue: 412, flow: 'chore' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
  });
});
