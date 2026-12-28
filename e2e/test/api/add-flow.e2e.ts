import { ApiRefusal } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import {
  BUG_FIX,
  BUG_FIX_WITH_A_GATE_ON_THE_TEST,
  NOT_YAML,
  RETURNS_NOWHERE,
  SPIKE,
  STAGE_WITH_NO_STEPS,
  TRIAGE,
  TWO_FLOWS,
  WITH_WORDS_AROUND_IT,
} from '../../testers/flow/written-flows.js';

// A flow is added by describing it. Claude writes the flow from the description, T-Flow reads
// what it wrote as it reads the flows file, and the human gets a draft to look at. Nothing is in
// the file until they add the draft, and then the file holds one flow more and everything it
// held before.
//
// In these tests Claude is a puppet: `flowWriter.writes(...)` says what it answers, and
// `flowWriter.asked()` reads back what it was asked.

const A_BUG_FIX =
  'A bug fix. The agent reproduces the bug in a failing test, then fixes it. I look the fix over.';

/** Everything a refusal says: its message, then each thing it found wrong. */
async function saidIn(refused: Promise<unknown>): Promise<string> {
  const refusal = await refused.catch((error: unknown) => error);
  if (!(refusal instanceof ApiRefusal)) throw new Error('The API did not refuse.');
  return [refusal.message, ...refusal.issues].join('\n');
}

test.describe('describing a flow', () => {
  test('answers with the flow Claude wrote from it, read as a flow of the file is', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    const { flow } = await api.draftFlow({ description: A_BUG_FIX });

    expect(flow).toMatchObject({
      name: 'Bug fix',
      description: 'For a bug: reproduce it in a test, fix it, and have the fix looked over.',
      input: 'description',
    });
    expect(flow.stages.map((stage) => stage.name)).toEqual(['Reproduce', 'Fix']);
    expect(flow.stages.flatMap((stage) => stage.steps).map((step) => [step.name, step.by])).toEqual(
      [
        ['Write a failing test', 'agent'],
        ['Fix the bug', 'agent'],
        ['Look it over', 'human'],
      ],
    );
  });

  test('the draft carries what the agent is told at each step, and where changes return', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    const { flow } = await api.draftFlow({ description: A_BUG_FIX });

    const steps = flow.stages.flatMap((stage) => stage.steps);
    expect(steps[0]?.guidance).toBe(
      'Reproduce the bug in a test that fails. Change no other code.',
    );
    expect(steps[2]?.changesReturnTo).toBe('reproduce');
  });

  test('the draft is also the flow as it would be written in the file', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    const { yaml } = await api.draftFlow({ description: A_BUG_FIX });

    expect(yaml).toContain('flows:\n  bug-fix:\n    name: Bug fix\n');
    expect(yaml).toContain('guidance: Make the failing test pass, then run the checks.');
  });

  test('says what the flow takes, and a flow that names nothing takes a description', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writesEach([TRIAGE, SPIKE]);

    const triage = await api.draftFlow({ description: 'Size a new issue and wait for my call.' });
    const spike = await api.draftFlow({ description: 'A spike: the quickest thing that answers.' });

    expect(triage.flow.input).toBe('issue');
    expect(spike.flow.input).toBe('description');
  });

  test('waits for Claude, and is answered when Claude is', async ({ api, flowWriter }) => {
    const draft = api.draftFlow({ description: A_BUG_FIX });
    await expect.poll(() => flowWriter.waiting()).toBe(1);

    await flowWriter.writes(BUG_FIX);

    expect((await draft).flow.name).toBe('Bug fix');
    expect(await flowWriter.waiting()).toBe(0);
  });

  test('saves nothing: a draft is not a flow yet', async ({ api, project, flowWriter }) => {
    const file = await project.read('.t-flow/flows.yaml');
    await flowWriter.writes(BUG_FIX);

    await api.draftFlow({ description: A_BUG_FIX });

    expect(await project.read('.t-flow/flows.yaml')).toBe(file);
    expect((await api.flows()).flows.map((flow) => flow.name)).toEqual([
      'GitHub issue',
      'Quick fix',
      'Hardened change',
    ]);
  });
});

test.describe('what Claude is asked', () => {
  test('is the description, word for word', async ({ api, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);

    await api.draftFlow({ description: A_BUG_FIX });

    expect(await flowWriter.asked()).toHaveLength(1);
    expect(await flowWriter.lastAsked()).toContain(A_BUG_FIX);
  });

  test('comes with the format of a flow, so that Claude needs to know nothing else', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    await api.draftFlow({ description: A_BUG_FIX });

    const asked = await flowWriter.lastAsked();
    for (const part of [
      'by: agent',
      'by: human',
      'guidance',
      'input: issue',
      'input: description',
      'changes_return_to',
    ]) {
      expect(asked).toContain(part);
    }
  });

  test('names the flows there are already, so that the new one is told apart', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    await api.draftFlow({ description: A_BUG_FIX });

    const asked = await flowWriter.lastAsked();
    expect(asked).toContain('GitHub issue');
    expect(asked).toContain('Quick fix');
    expect(asked).toContain('Hardened change');
  });
});

test.describe('an answer of Claude’s that is not a flow T-Flow can run', () => {
  test('goes back to Claude with every problem and where it is, and the next answer is the draft', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writesEach([STAGE_WITH_NO_STEPS, BUG_FIX]);

    const { flow } = await api.draftFlow({ description: A_BUG_FIX });

    expect(flow.stages.map((stage) => stage.name)).toEqual(['Reproduce', 'Fix']);
    const [first, second] = await flowWriter.asked();
    expect(first).not.toContain('flows.bug-fix.stages[0].steps');
    expect(second).toContain(A_BUG_FIX);
    expect(second).toContain('flows.bug-fix.stages[0].steps');
    expect(second).toContain('a stage needs at least one step');
  });

  for (const { what, answer, problem } of [
    { what: 'is not YAML', answer: NOT_YAML, problem: 'not valid YAML' },
    { what: 'breaks a rule of flows', answer: RETURNS_NOWHERE, problem: 'no stage "nowhere"' },
    { what: 'holds two flows where one was asked for', answer: TWO_FLOWS, problem: 'one flow' },
  ]) {
    test(`so does one that ${what}`, async ({ api, flowWriter }) => {
      await flowWriter.writesEach([answer, BUG_FIX]);

      const { flow } = await api.draftFlow({ description: A_BUG_FIX });

      expect(flow.name).toBe('Bug fix');
      expect((await flowWriter.asked())[1]).toContain(problem);
    });
  }

  test('an answer with words around the flow is read for the flow alone', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(WITH_WORDS_AROUND_IT);

    const { flow, yaml } = await api.draftFlow({ description: A_BUG_FIX });

    expect(flow.name).toBe('Bug fix');
    expect(yaml).not.toContain('Here is the flow');
    expect(await flowWriter.asked()).toHaveLength(1);
  });

  test('Claude is asked three times at most, and then the refusal tells the last problems', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writesEach([NOT_YAML, RETURNS_NOWHERE, STAGE_WITH_NO_STEPS]);

    const refused = api.draftFlow({ description: A_BUG_FIX });

    await expect(refused).rejects.toMatchObject({
      status: 502,
      code: 'flow_not_written',
      message: expect.stringContaining('Claude did not write a flow that T-Flow can run.'),
      issues: expect.arrayContaining([expect.stringContaining('flows.bug-fix.stages[0].steps')]),
    });
    expect(await flowWriter.asked()).toHaveLength(3);
    expect(await flowWriter.waiting()).toBe(0);
  });
});

test.describe('when Claude cannot be asked', () => {
  test('the refusal says why, and Claude is not asked again', async ({ api, flowWriter }) => {
    await flowWriter.fails(
      'Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY',
    );

    const refused = api.draftFlow({ description: A_BUG_FIX });

    await expect(refused).rejects.toMatchObject({
      status: 502,
      code: 'claude_unavailable',
      message: expect.stringContaining('Claude is not signed in'),
    });
    expect(await flowWriter.asked()).toHaveLength(1);
  });

  test('a caller that goes away is not waited for', async ({ api, flowWriter }) => {
    const gone = new AbortController();
    const asking = api.fetch('/api/flows/drafts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ description: A_BUG_FIX }),
      signal: gone.signal,
    });
    await expect.poll(() => flowWriter.waiting()).toBe(1);

    gone.abort();
    await asking.catch(() => undefined);

    await expect.poll(() => flowWriter.waiting()).toBe(0);
  });
});

test.describe('a description', () => {
  for (const { what, description } of [
    { what: 'with nothing in it', description: '' },
    { what: 'of spaces alone', description: '   \n  ' },
    { what: 'longer than 4,000 characters', description: 'A long flow. '.repeat(400) },
  ]) {
    test(`${what} is refused, and Claude is not asked`, async ({ api, flowWriter }) => {
      await expect(api.draftFlow({ description })).rejects.toMatchObject({
        status: 400,
        code: 'invalid_input',
      });

      expect(await flowWriter.asked()).toEqual([]);
    });
  }

  test('of 4,000 characters is taken', async ({ api, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);

    const { flow } = await api.draftFlow({ description: 'x'.repeat(4_000) });

    expect(flow.name).toBe('Bug fix');
  });
});

test.describe('changing a draft', () => {
  test('has Claude write it again, told the draft and what to change in it', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writesEach([BUG_FIX, BUG_FIX_WITH_A_GATE_ON_THE_TEST]);
    const draft = await api.draftFlow({ description: A_BUG_FIX });

    const changed = await api.draftFlow({
      description: A_BUG_FIX,
      revises: { yaml: draft.yaml, changes: 'I want to approve the test before the fix.' },
    });

    expect(changed.flow.stages[0]?.steps.map((step) => [step.name, step.by])).toEqual([
      ['Write a failing test', 'agent'],
      ['Approve the test', 'human'],
    ]);
    const asked = await flowWriter.lastAsked();
    expect(asked).toContain(A_BUG_FIX);
    expect(asked).toContain('name: Look it over');
    expect(asked).toContain('I want to approve the test before the fix.');
  });

  test('is refused with nothing to change, and Claude is not asked', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);
    const draft = await api.draftFlow({ description: A_BUG_FIX });

    const refused = api.draftFlow({
      description: A_BUG_FIX,
      revises: { yaml: draft.yaml, changes: '  ' },
    });

    await expect(refused).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
    expect(await flowWriter.asked()).toHaveLength(1);
  });
});

test.describe('adding a draft', () => {
  test('puts the flow in the file, after the flows that are there', async ({ api, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    const draft = await api.draftFlow({ description: A_BUG_FIX });

    const added = await api.addFlow(draft);

    expect(added).toMatchObject({ id: 'bug-fix', name: 'Bug fix', default: false });
    expect((await api.flows()).flows.map((flow) => flow.id)).toEqual([
      'github-issue',
      'quick-fix',
      'hardened-change',
      'bug-fix',
    ]);
  });

  test('keeps every word the file had, its comments too', async ({ api, project, flowWriter }) => {
    const before = `# Our flows. Ask Dana before changing the first.\n${await project.read('.t-flow/flows.yaml')}`;
    await project.writeFlows(before);
    await flowWriter.writes(BUG_FIX);
    const draft = await api.draftFlow({ description: A_BUG_FIX });

    await api.addFlow(draft);

    const after = await project.read('.t-flow/flows.yaml');
    expect(after.startsWith(before.trimEnd())).toBe(true);
    expect(after).toContain('  bug-fix:\n    name: Bug fix\n');
  });

  test('work can follow the flow at once, and its agent is told the first step', async ({
    api,
    works,
    agents,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);
    await api.addFlow(await api.draftFlow({ description: A_BUG_FIX }));

    const work = await works.add('Retries loop forever on a 410', { flow: 'bug-fix' });

    expect(work).toMatchObject({ stage: 'Reproduce', step: 'Write a failing test' });
    expect(await agents.of(work).lastTold()).toContain(
      'Reproduce the bug in a test that fails. Change no other code.',
    );
  });

  test('tells whoever listens, as a saved file does', async ({ api, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    const draft = await api.draftFlow({ description: A_BUG_FIX });
    const events = await api.events();

    await api.addFlow(draft);

    const announced = await events.next((event) => event.type === 'flows');
    expect(announced.data).toMatchObject({
      file: '.t-flow/flows.yaml',
      problem: null,
      flows: [
        { id: 'github-issue' },
        { id: 'quick-fix' },
        { id: 'hardened-change' },
        { id: 'bug-fix' },
      ],
    });
    events.close();
  });

  test('gives the flow an id from its name, and another when that one is taken', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);
    const draft = await api.draftFlow({ description: A_BUG_FIX });

    const first = await api.addFlow(draft);
    const second = await api.addFlow(draft);

    expect([first.id, second.id]).toEqual(['bug-fix', 'bug-fix-2']);
    expect((await api.flows()).flows.map((flow) => flow.name).slice(-2)).toEqual([
      'Bug fix',
      'Bug fix',
    ]);
  });

  test('never takes the default from the flow that has it, whatever Claude wrote', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(
      BUG_FIX.replace('    name: Bug fix\n', '    name: Bug fix\n    default: true\n'),
    );
    const draft = await api.draftFlow({ description: A_BUG_FIX });

    await api.addFlow(draft);

    const { flows, problem } = await api.flows();
    expect(problem).toBeNull();
    expect(flows.map((flow) => [flow.id, flow.default])).toEqual([
      ['github-issue', true],
      ['quick-fix', false],
      ['hardened-change', false],
      ['bug-fix', false],
    ]);
  });

  test('survives a restart, being in the file', async ({ api, server, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    await api.addFlow(await api.draftFlow({ description: A_BUG_FIX }));

    await server.restart();

    expect((await api.flows()).flows.map((flow) => flow.id)).toContain('bug-fix');
  });
});

test.describe('what cannot be added', () => {
  for (const { what, yaml, where } of [
    { what: 'a flow T-Flow cannot run', yaml: STAGE_WITH_NO_STEPS, where: 'stages[0].steps' },
    { what: 'what is not YAML', yaml: NOT_YAML, where: 'not valid YAML' },
    { what: 'two flows at once', yaml: TWO_FLOWS, where: 'one flow' },
  ]) {
    test(`${what} is refused with what is wrong, and the file is as it was`, async ({
      api,
      project,
    }) => {
      const file = await project.read('.t-flow/flows.yaml');

      const refused = api.addFlow({ yaml });

      await expect(refused).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
      expect(await saidIn(refused)).toContain(where);
      expect(await project.read('.t-flow/flows.yaml')).toBe(file);
    });
  }

  test('nothing is added while the flows file is not valid: it is to be put right first', async ({
    api,
    project,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);
    const draft = await api.draftFlow({ description: A_BUG_FIX });
    const broken = 'flows:\n  broken:\n    name: Broken\n    stages: []\n';
    await project.writeFlows(broken);
    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();

    const refused = api.addFlow(draft);

    await expect(refused).rejects.toMatchObject({
      status: 409,
      code: 'flows_not_valid',
      message: expect.stringContaining('.t-flow/flows.yaml is not valid'),
    });
    expect(await project.read('.t-flow/flows.yaml')).toBe(broken);
  });
});

test.describe('the first flow of a repository', () => {
  test.use({ flows: null });

  test('makes the flows file, with how a flow is written above it', async ({
    api,
    project,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    await api.addFlow(await api.draftFlow({ description: A_BUG_FIX }));

    const file = await project.read('.t-flow/flows.yaml');
    expect(file).toMatch(/^# The flows of this repository/);
    expect(file).toContain('#   by: agent');
    expect(file).toContain('#   by: human');
    expect(file).toContain('\nflows:\n  bug-fix:\n    name: Bug fix\n');
  });

  test('is the default, being the only one', async ({ api, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);

    const draft = await api.draftFlow({ description: A_BUG_FIX });
    const added = await api.addFlow(draft);

    expect(draft.flow.default).toBe(true);
    expect(added.default).toBe(true);
  });

  test('lets work be added, which follows it', async ({ api, works, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);
    await api.addFlow(await api.draftFlow({ description: A_BUG_FIX }));

    const work = await works.add('Retries loop forever on a 410');

    expect(work).toMatchObject({ flow: { name: 'Bug fix' }, step: 'Write a failing test' });
  });

  test('Claude is told that there are no flows yet', async ({ api, flowWriter }) => {
    await flowWriter.writes(BUG_FIX);

    await api.draftFlow({ description: A_BUG_FIX });

    expect(await flowWriter.lastAsked()).toContain('There are no flows yet.');
  });
});

test.describe('in a repository that is not trusted yet', () => {
  test.use({ trusted: false });

  test('Claude is asked for nothing, and nothing is added', async ({
    api,
    project,
    flowWriter,
  }) => {
    const file = await project.read('.t-flow/flows.yaml');
    const NOT_TRUSTED = { status: 403, code: 'not_trusted' };

    await expect(api.draftFlow({ description: A_BUG_FIX })).rejects.toMatchObject(NOT_TRUSTED);
    await expect(api.addFlow({ yaml: BUG_FIX })).rejects.toMatchObject(NOT_TRUSTED);

    expect(await flowWriter.asked()).toEqual([]);
    expect(await project.read('.t-flow/flows.yaml')).toBe(file);
  });
});

test.describe('a caller without the key', () => {
  test('gets no draft and adds no flow', async ({ server, api, flowWriter }) => {
    const stranger = async (path: string, body: unknown) =>
      (
        await fetch(new URL(path, server.url), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
      ).status;

    expect(await stranger('/api/flows/drafts', { description: A_BUG_FIX })).toBe(401);
    expect(await stranger('/api/flows', { yaml: BUG_FIX })).toBe(401);
    expect(await stranger('/puppet/flow-writer/answers', { text: BUG_FIX })).toBe(401);

    expect(await flowWriter.asked()).toEqual([]);
    expect((await api.flows()).flows).toHaveLength(3);
  });
});
