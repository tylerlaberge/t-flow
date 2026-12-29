import { describe, expect, test } from 'vitest';
import { FlowsReader } from '../../src/flows/flows-reader.js';
import { flowsOf } from '../fakes/flows.js';

const reader = new FlowsReader('.t-flow/flows.yaml');

/** Every problem the reader names in a flows file, or none when it is valid. */
function problemsOf(yaml: string): string[] {
  const reading = reader.read(yaml);
  return reading.valid ? [] : reading.problem.issues;
}

const ONE_STEP = `
flows:
  tiny:
    name: Tiny
    stages:
      - name: Do the work
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
`;

describe('a valid flows file', () => {
  test('one flow with one stage and one step is enough', () => {
    const [tiny] = flowsOf(ONE_STEP);

    expect(tiny).toMatchObject({ id: 'tiny', name: 'Tiny', default: true });
    expect(tiny?.stages[0]?.steps[0]).toMatchObject({ name: 'Do it', by: 'agent' });
  });

  test('a stage and a step with no id get one from their name', () => {
    const [tiny] = flowsOf(ONE_STEP);

    expect(tiny?.stages[0]?.id).toBe('do-the-work');
    expect(tiny?.stages[0]?.steps[0]?.id).toBe('do-it');
  });

  test('a gate returns to its own stage, else to its flow’s, else to the first stage', () => {
    const [flow] = flowsOf(`
flows:
  three:
    name: Three
    stages:
      - name: One
        steps:
          - { by: agent, name: Draft, guidance: Draft it. }
          - { by: human, name: Gate with nothing named }
      - name: Two
        steps:
          - { by: human, name: Gate with its own, changes_return_to: two }
          - { by: human, name: Gate that never goes back, changes_return_to: none }
`);
    const returns = flow?.stages
      .flatMap((stage) => stage.steps)
      .map((step) => step.changesReturnTo);

    expect(returns).toEqual([null, 'one', 'two', null]);
  });

  test('a flow takes the input it names, and a description when it names none', () => {
    const [tiny] = flowsOf(ONE_STEP);
    const [tracked] = flowsOf(ONE_STEP.replace('name: Tiny', 'name: Tiny\n    input: link'));

    expect(tiny?.input).toBe('description');
    expect(tracked?.input).toBe('link');
  });

  test('an input of the time when a GitHub issue was the only link is a link', () => {
    const [tiny] = flowsOf(ONE_STEP.replace('name: Tiny', 'name: Tiny\n    input: issue'));

    expect(tiny?.input).toBe('link');
  });

  test('an input that is neither a link nor a description is a problem, named where it is', () => {
    const problems = problemsOf(ONE_STEP.replace('name: Tiny', 'name: Tiny\n    input: ticket'));

    expect(problems).toEqual(['flows.tiny.input: must be link or description']);
  });

  test('the first flow is the default unless another is marked', () => {
    const flows = flowsOf(`
flows:
  one: { name: One, stages: [{ name: A, steps: [{ by: human, name: Do }] }] }
  two: { name: Two, default: true, stages: [{ name: A, steps: [{ by: human, name: Do }] }] }
`);

    expect(flows.map((flow) => flow.default)).toEqual([false, true]);
  });
});

describe('the flows of a file', () => {
  test('are in the order they are written in, though the id of one is a number', () => {
    const flow =
      '{ name: Go, stages: [{ name: Go, steps: [{ name: Go, by: agent, guidance: Go. }] }] }';
    const flows = flowsOf(
      `flows:\n  quick: ${flow}\n  404: ${flow}\n  close: ${flow}\n  "7": ${flow}\n`,
    );

    expect(flows.map(({ id }) => id)).toEqual(['quick', '404', 'close', '7']);
    expect(flows.find((one) => one.default)?.id).toBe('quick');
  });
});

describe('a flows file with no flows', () => {
  test.each([
    ['an empty file', ''],
    ['one with only comments', '# Ours.\n'],
    ['one that says so', 'flows: {}'],
    ['one with nothing after the word', 'flows:\n'],
  ])('%s is valid, and holds none', (_what, yaml) => {
    expect(reader.read(yaml)).toEqual({ valid: true, flows: [] });
  });
});

describe('a flows file that is not valid', () => {
  test('is told as not valid YAML when it does not parse', () => {
    const reading = reader.read('flows: [');

    expect(reading).toMatchObject({
      valid: false,
      problem: { message: '.t-flow/flows.yaml is not valid YAML.' },
    });
  });

  test('names each problem by where it is in the file', () => {
    const problems = problemsOf(`
flows:
  broken:
    name: Broken
    stages:
      - name: Build
        steps:
          - { by: robot, name: Do it, guidance: Do the work. }
          - { by: agent, name: Check it }
`);

    expect(problems).toEqual([
      'flows.broken.stages[0].steps[0].by: a step is done by agent or human',
      "flows.broken.stages[0].steps[1].guidance: a step of the agent's needs guidance: what the agent is told at this step",
    ]);
  });

  test('names every problem at once, of its shape and of its rules', () => {
    const problems = problemsOf(`
flows:
  broken:
    name: Broken
    changes_return_to: nowhere
    stages:
      - name: Build
        steps: []
`);

    expect(problems).toEqual([
      'flows.broken.stages[0].steps: a stage needs at least one step',
      'flows.broken.changes_return_to: there is no stage "nowhere" in this flow',
    ]);
  });

  test('refuses a gate that would send work forward', () => {
    const problems = problemsOf(`
flows:
  broken:
    name: Broken
    changes_return_to: ship
    stages:
      - name: Build
        steps:
          - { by: agent, name: Do it, guidance: Do the work. }
          - { by: human, name: Judge it }
      - name: Ship
        steps:
          - { by: human, name: Ship it }
`);

    expect(problems).toEqual([
      'flows.broken.stages[0].steps[1].changes_return_to: "ship" comes after this step: changes return to this stage or an earlier one',
    ]);
  });

  test('refuses two stages that come to the same id', () => {
    const problems = problemsOf(`
flows:
  broken:
    name: Broken
    stages:
      - { name: Build, steps: [{ by: human, name: One }] }
      - { name: build, steps: [{ by: human, name: Two }] }
`);

    expect(problems).toEqual([
      'flows.broken.stages[1].id: "build" is used twice: give each stage an id of its own',
    ]);
  });

  test('says so when what it holds is not under the word flows', () => {
    expect(problemsOf('flow: {}')).toEqual(['flows: must hold flows, each under an id of its own']);
  });
});
