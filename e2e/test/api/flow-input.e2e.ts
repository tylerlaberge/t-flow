import { expect, test } from '../../testers/fixtures.js';

// Each flow names what its work is given as: a link, or a description in the human's own words. It
// says so with `input` in the flows file. A flow that names no input takes a description. Work given
// as the other kind is refused.

test.use({ flows: 'inputs.yaml' });

const ISSUE = 'https://github.com/quietloop/switchyard/issues/412';

test.describe('what a flow takes', () => {
  test('is a link or a description, and a description when the file does not say', async ({
    api,
  }) => {
    const { flows } = await api.flows();

    expect(flows.map((flow) => [flow.name, flow.input])).toEqual([
      ['From an issue', 'link'],
      ['One-off task', 'description'],
      ['Chore', 'description'],
    ]);
  });

  test('any other word makes the file invalid, and the two it takes are named', async ({
    api,
    project,
  }) => {
    const file = await project.readFlows();

    await project.writeFlows(file.replace('input: description', 'input: ticket'));

    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
    const { problem } = await api.flows();
    expect(problem?.issues.join('\n')).toContain('flows.one-off.input');
    expect(problem?.issues.join('\n')).toContain('link or description');
  });

  test('work keeps the input of its flow as it was when the work was added', async ({
    api,
    project,
  }) => {
    const work = await api.addWork({ description: 'Bump Node to 22', flow: 'one-off' });
    const file = await project.readFlows();

    await project.writeFlows(file.replace('input: description', 'input: link'));

    await expect.poll(async () => (await api.flows()).flows[1]?.input).toBe('link');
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

  test('refuses a link, and says what the flow takes', async ({ api }) => {
    await expect(api.addWork({ link: ISSUE, flow: 'one-off' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining('"One-off task" takes a description, not a link.'),
    });
  });

  test('a refused link leaves nothing behind: no work, no branch, no worktree', async ({
    api,
    project,
  }) => {
    await api.addWork({ link: ISSUE, flow: 'one-off' }).catch(() => undefined);

    expect(await api.listWork()).toEqual([]);
    expect(await project.branches()).toEqual(['main']);
    expect(await project.worktrees()).toEqual([]);
  });
});

test.describe('a flow that takes a link', () => {
  test('takes work from an issue', async ({ api }) => {
    const work = await api.addWork({ link: ISSUE, flow: 'from-issue' });

    expect(work).toMatchObject({
      source: { kind: 'link', url: ISSUE },
      flow: { name: 'From an issue', input: 'link' },
    });
  });

  test('refuses a description, and says what the flow takes', async ({ api }) => {
    await expect(
      api.addWork({ description: 'Bump Node to 22', flow: 'from-issue' }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining('"From an issue" takes a link, not a description.'),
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

  test('refuses a link', async ({ api }) => {
    await expect(api.addWork({ link: ISSUE, flow: 'chore' })).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
    });
  });
});

// A flow could once take a GitHub issue and no other link, which it said with `input: issue`.
test.describe('a flow that says `input: issue`, as flows did before', () => {
  test('takes a link, whichever it is', async ({ api, project }) => {
    const file = await project.readFlows();
    await project.writeFlows(file.replace('input: description', 'input: issue'));
    await expect.poll(async () => (await api.flows()).flows[1]?.input).toBe('link');

    const work = await api.addWork({
      link: 'https://acme.atlassian.net/browse/PAY-123',
      flow: 'one-off',
    });

    expect((await api.flows()).problem).toBeNull();
    expect(work.links.map((link) => link.name)).toEqual(['PAY-123']);
  });
});
