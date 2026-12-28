import type { Flow, Step } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// A flow is the stages a piece of work goes through. It is configuration: `.t-flow/flows.yaml`
// names the stages, the steps of each, who does each step (the agent or the human), what the
// agent is told, and where a request for changes sends the work. Nothing about a flow is in code.

function stepNamed(flow: Flow | undefined, name: string): Step | undefined {
  return flow?.stages.flatMap((stage) => stage.steps).find((step) => step.name === name);
}

test.describe('the flows a repository configures', () => {
  test('are listed in the order of the file', async ({ api }) => {
    const { flows } = await api.flows();

    expect(flows.map((flow) => flow.id)).toEqual(['github-issue', 'quick-fix', 'hardened-change']);
    expect(flows.map((flow) => flow.name)).toEqual([
      'GitHub issue',
      'Quick fix',
      'Hardened change',
    ]);
  });

  test('each has its stages in order, whatever their number', async ({ api }) => {
    const { flows } = await api.flows();
    const stages = Object.fromEntries(
      flows.map((flow) => [flow.id, flow.stages.map((stage) => stage.name)]),
    );

    expect(stages['github-issue']).toEqual(['Plan', 'TDD', 'Develop', 'Review', 'Merge']);
    expect(stages['quick-fix']).toEqual(['Fix', 'Check', 'Merge']);
    expect(stages['hardened-change']).toHaveLength(7);
  });

  test('each stage has its steps, and who does each', async ({ api }) => {
    const { flows } = await api.flows();
    const review = flows[0]?.stages.find((stage) => stage.name === 'Review');

    expect(review?.steps.map((step) => [step.name, step.by])).toEqual([
      ['Run the code-review agent', 'agent'],
      ['Approve the code', 'human'],
    ]);
  });

  test('a stage may be the agent’s alone, the human’s alone, or several steps of the agent', async ({
    api,
  }) => {
    const { flows } = await api.flows();
    const who = (flow: Flow | undefined, stageName: string) =>
      flow?.stages.find((stage) => stage.name === stageName)?.steps.map((step) => step.by);

    expect(who(flows[0], 'Develop')).toEqual(['agent']);
    expect(who(flows[0], 'Merge')).toEqual(['human']);
    expect(who(flows[2], 'Security review')).toEqual(['agent', 'agent', 'human']);
  });

  test('each step carries the guidance written for it', async ({ api }) => {
    const { flows } = await api.flows();

    expect(stepNamed(flows[0], 'Write the tests first')?.guidance).toContain(
      'Use the tdd skill, first half.',
    );
    expect(stepNamed(flows[0], 'Approve the plan')?.guidance).toBe(
      'You judge the plan the agent hands over.',
    );
  });

  test('one flow is the default: the one that is marked', async ({ api, project }) => {
    const quickFixMarked = (await project.read('.t-flow/flows.yaml'))
      .replace('    default: true\n', '')
      .replace('    name: Quick fix\n', '    name: Quick fix\n    default: true\n');

    await project.writeFlows(quickFixMarked);

    await expect
      .poll(async () => (await api.flows()).flows.map((flow) => flow.default))
      .toEqual([false, true, false]);
  });

  test('with none marked, the first flow is the default', async ({ api, project }) => {
    const noneMarked = (await project.read('.t-flow/flows.yaml'))
      .replace('    default: true\n', '')
      .replace('name: GitHub issue', 'name: Issue');
    await project.writeFlows(noneMarked);
    await expect.poll(async () => (await api.flows()).flows[0]?.name).toBe('Issue');

    expect((await api.flows()).flows.map((flow) => flow.default)).toEqual([true, false, false]);
  });

  test('says which file they come from', async ({ api }) => {
    const flows = await api.flows();

    expect(flows.file).toBe('.t-flow/flows.yaml');
    expect(flows.problem).toBeNull();
  });
});

test.describe('where a request for changes returns to', () => {
  test('a gate returns to the stage its flow names', async ({ api }) => {
    const { flows } = await api.flows();

    expect(stepNamed(flows[0], 'Approve the plan')?.changesReturnTo).toBe('plan');
    expect(stepNamed(flows[0], 'Approve the code')?.changesReturnTo).toBe('plan');
    expect(stepNamed(flows[1], 'Look it over')?.changesReturnTo).toBe('fix');
  });

  test('a gate can name a stage of its own', async ({ api }) => {
    const { flows } = await api.flows();

    expect(stepNamed(flows[2], 'Approve the design')?.changesReturnTo).toBe('design');
    expect(stepNamed(flows[2], 'Approve the security review')?.changesReturnTo).toBe('implement');
  });

  test('a step can be one that never goes back', async ({ api }) => {
    const { flows } = await api.flows();

    expect(stepNamed(flows[0], 'Merge')?.changesReturnTo).toBeNull();
  });

  test('an agent’s step has nowhere to return to: only a human asks for changes', async ({
    api,
  }) => {
    const { flows } = await api.flows();

    expect(stepNamed(flows[0], 'Implement')?.changesReturnTo).toBeNull();
  });
});

test.describe('editing the flows file while T-Flow runs', () => {
  test('a saved change is read without a restart', async ({ api, project }) => {
    const renamed = (await project.read('.t-flow/flows.yaml')).replace('name: Plan', 'name: Shape');

    await project.writeFlows(renamed);

    await expect.poll(async () => (await api.flows()).flows[0]?.stages[0]?.name).toBe('Shape');
  });

  test('a file that is not valid changes nothing, and its problems are told', async ({
    api,
    project,
  }) => {
    await project.writeFlows('flows:\n  broken:\n    name: Broken\n    stages: []\n');

    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
    const { flows, problem } = await api.flows();
    expect(flows.map((flow) => flow.name)).toEqual([
      'GitHub issue',
      'Quick fix',
      'Hardened change',
    ]);
    expect(problem?.issues.join('\n')).toContain('flows.broken.stages');
  });

  test('the problem goes away once the file is valid again', async ({ api, project }) => {
    const valid = await project.read('.t-flow/flows.yaml');
    await project.writeFlows('flows: [');
    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();

    await project.writeFlows(valid);

    await expect.poll(async () => (await api.flows()).problem).toBeNull();
  });
});

// A repository starts with no flows. T-Flow brings none of its own: the developer adds the first
// in the app, by describing it (`add-flow.e2e.ts`), or writes the file. Until then there is
// nothing for work to follow, and that is a state like any other, not a problem.

test.describe('a repository with no flows yet', () => {
  test.use({ flows: null });

  test('has none, and nothing is wrong with that', async ({ api }) => {
    expect(await api.flows()).toEqual({ file: '.t-flow/flows.yaml', flows: [], problem: null });
  });

  test('takes no work: there is no flow for it to follow', async ({ api }) => {
    const refused = api.addWork({ description: 'Bump Node to 22 and fix the Docker build' });

    await expect(refused).rejects.toMatchObject({
      status: 400,
      code: 'unknown_flow',
      message: expect.stringContaining('There are no flows yet. Add a flow first.'),
    });
    expect(await api.listWork()).toEqual([]);
  });

  test('reads a flows file written by hand, without a restart', async ({ api, project }) => {
    await project.useFlows('one-flow.yaml');

    await expect.poll(async () => (await api.flows()).flows).toHaveLength(1);
    expect((await api.flows()).problem).toBeNull();
  });
});

test.describe('a flows file with no flows in it', () => {
  test('is a repository with none, and T-Flow starts', async ({ project, idleServer }) => {
    await project.writeFlows('flows: {}\n');

    await idleServer.start();

    expect(idleServer.output).toContain('listening at');
    expect(idleServer.output).toContain('No flows yet');
  });

  test('so is one that is deleted while T-Flow runs: its flows are gone, and nothing is wrong', async ({
    api,
    project,
  }) => {
    await project.delete('.t-flow/flows.yaml');

    await expect.poll(async () => (await api.flows()).flows).toEqual([]);
    expect((await api.flows()).problem).toBeNull();
  });

  test('work on the board keeps the flow it was added with', async ({ api, project, works }) => {
    const work = await works.add();

    await project.delete('.t-flow/flows.yaml');
    await expect.poll(async () => (await api.flows()).flows).toEqual([]);

    expect((await api.work(work.id)).flow.name).toBe('GitHub issue');
  });
});

// T-Flow does not start on a flows file it cannot run. It names the file, and every problem in
// it at once, each by where it is in the file.

const NOT_VALID: { name: string; yaml: string; where: string; why: RegExp }[] = [
  {
    name: 'a file that is not YAML',
    yaml: 'flows: [',
    where: '.t-flow/flows.yaml',
    why: /not valid YAML/i,
  },
  {
    name: 'a flow with no stages',
    yaml: `
flows:
  broken:
    name: Broken
    stages: []
`,
    where: 'flows.broken.stages',
    why: /at least one stage/i,
  },
  {
    name: 'a stage with no steps',
    yaml: `
flows:
  broken:
    name: Broken
    stages:
      - name: Build
        steps: []
`,
    where: 'flows.broken.stages[0].steps',
    why: /at least one step/i,
  },
  {
    name: 'a step done by neither the agent nor the human',
    yaml: `
flows:
  broken:
    name: Broken
    stages:
      - name: Build
        steps:
          - by: robot
            name: Do it
            guidance: Do the work.
`,
    where: 'flows.broken.stages[0].steps[0].by',
    why: /agent or human/i,
  },
  {
    name: 'an agent’s step with no guidance',
    yaml: `
flows:
  broken:
    name: Broken
    stages:
      - name: Build
        steps:
          - by: agent
            name: Do it
`,
    where: 'flows.broken.stages[0].steps[0].guidance',
    why: /what the agent is told/i,
  },
  {
    name: 'a step with no name',
    yaml: `
flows:
  broken:
    name: Broken
    stages:
      - name: Build
        steps:
          - by: agent
            guidance: Do the work.
`,
    where: 'flows.broken.stages[0].steps[0].name',
    why: /needs a name/i,
  },
  {
    name: 'two stages with the same id',
    yaml: `
flows:
  broken:
    name: Broken
    stages:
      - id: build
        name: Build
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
      - id: build
        name: Build again
        steps:
          - { by: agent, name: Do it again, guidance: Do the work again. }
`,
    where: 'flows.broken.stages[1].id',
    why: /"build" is used twice/i,
  },
  {
    name: 'changes returned to a stage that does not exist',
    yaml: `
flows:
  broken:
    name: Broken
    changes_return_to: nowhere
    stages:
      - id: build
        name: Build
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
          - { by: human, name: Judge it }
`,
    where: 'flows.broken.changes_return_to',
    why: /no stage "nowhere"/i,
  },
  {
    name: 'changes returned to a stage that comes after the gate',
    yaml: `
flows:
  broken:
    name: Broken
    stages:
      - id: build
        name: Build
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
          - { by: human, name: Judge it, changes_return_to: ship }
      - id: ship
        name: Ship
        steps:
          - { by: agent, name: Ship it, guidance: Ship the work. }
`,
    where: 'flows.broken.stages[0].steps[1].changes_return_to',
    why: /comes after/i,
  },
  {
    name: 'two flows marked as the default',
    yaml: `
flows:
  one:
    name: One
    default: true
    stages:
      - name: Build
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
  two:
    name: Two
    default: true
    stages:
      - name: Build
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
`,
    where: 'flows.two.default',
    why: /only one flow/i,
  },
];

test.describe('a flows file that is not valid stops the start', () => {
  for (const { name, yaml, where, why } of NOT_VALID) {
    test(name, async ({ project, idleServer }) => {
      await project.writeFlows(yaml);

      const start = idleServer.start();

      await expect(start).rejects.toThrow('.t-flow/flows.yaml');
      await expect(start).rejects.toThrow(where);
      await expect(start).rejects.toThrow(why);
    });
  }

  test('every problem is named at once', async ({ project, idleServer }) => {
    await project.writeFlows(`
flows:
  broken:
    name: Broken
    changes_return_to: nowhere
    stages:
      - name: Build
        steps: []
`);

    const start = idleServer.start();

    await expect(start).rejects.toThrow('flows.broken.changes_return_to');
    await expect(start).rejects.toThrow('flows.broken.stages[0].steps');
  });
});

test.describe('how little a flows file needs', () => {
  test('a flow with one stage and one step is enough', async ({ project, idleServer }) => {
    await project.writeFlows(`
flows:
  tiny:
    name: Tiny
    stages:
      - name: Do
        steps:
          - by: agent
            name: Do it
            guidance: Do the work.
`);

    await idleServer.start();

    expect(idleServer.output).toContain('listening at');
  });

  test('a stage without an id gets one from its name', async ({ project, server, api }) => {
    const withoutId = (await project.read('.t-flow/flows.yaml')).replace(
      '      - id: security-review\n        name: Security review\n',
      '      - name: Security review\n',
    );
    await project.writeFlows(withoutId);
    await server.restart();

    const { flows } = await api.flows();

    expect(flows[2]?.stages.map((stage) => stage.id)).toContain('security-review');
  });
});
