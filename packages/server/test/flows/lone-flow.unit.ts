import { describe, expect, test } from 'vitest';
import { EXAMPLE_FLOW } from '../../src/flows/example-flow.js';
import { LoneFlow } from '../../src/flows/lone-flow.js';

/** A flow named like this, under this id, as Claude might write it. */
function flowNamed(name: string, { id = 'written', more = '' } = {}): LoneFlow {
  const reading = LoneFlow.read(
    `flows:\n  ${id}:\n    name: ${name}\n${more}    stages:\n      - name: Do\n        steps:\n          - { by: agent, name: Do it, guidance: Do the work. }\n`,
  );
  if (!reading.valid) throw new Error(reading.problem.issues.join('\n'));
  return reading.flow;
}

describe('the id of a flow that is added', () => {
  test('comes from its name, whatever Claude called it', () => {
    expect(flowNamed('Bug fix').idAmong([])).toBe('bug-fix');
  });

  test('gets a number when another flow has it, and the next when that is taken too', () => {
    const flow = flowNamed('Bug fix');

    expect(flow.idAmong([{ id: 'bug-fix' }])).toBe('bug-fix-2');
    expect(flow.idAmong([{ id: 'bug-fix' }, { id: 'bug-fix-2' }])).toBe('bug-fix-3');
  });

  test('is the one Claude gave it when its name has no letter an id may hold', () => {
    expect(flowNamed('修正', { id: 'fix' }).idAmong([])).toBe('fix');
    expect(flowNamed('修正', { id: '修正' }).idAmong([])).toBe('flow');
  });
});

describe('a flow that one repository had for itself', () => {
  const named = '    description: Fix it.\n    model: haiku\n';

  test('names that one from then on, on a line of its own below what it is called', () => {
    const flow = flowNamed('Bug fix', { more: named }).onlyFor('quietloop/ledger');

    expect(flow.under('bug-fix').split('\n').slice(0, 5)).toEqual([
      'bug-fix:',
      '  name: Bug fix',
      '  description: Fix it.',
      '  repositories: [quietloop/ledger]',
      '  model: haiku',
    ]);
    expect(flow.draftAmong([]).flow.repositories).toEqual(['quietloop/ledger']);
  });

  test('stays as it is when it names some already', () => {
    const flow = flowNamed('Bug fix', { more: '    repositories: [books]\n' });

    expect(flow.onlyFor('quietloop/ledger')).toBe(flow);
  });

  test('is told from the same flow for every repository', () => {
    const flow = flowNamed('Bug fix');

    expect(flow.isSameAs(flow.onlyFor('ledger'))).toBe(false);
    expect(flow.onlyFor('ledger').isSameAs(flow.onlyFor('ledger'))).toBe(true);
  });
});

describe('a draft', () => {
  test('is the default only when it would be the first flow', () => {
    const flow = flowNamed('Bug fix');
    const [other] = [flowNamed('Spike').draftAmong([]).flow];

    expect(flow.draftAmong([]).flow.default).toBe(true);
    expect(flow.draftAmong(other ? [other] : []).flow.default).toBe(false);
  });

  test('is never written as the default, though Claude wrote it so', () => {
    const flow = flowNamed('Bug fix', { more: '    default: true\n' });

    expect(flow.draftAmong([]).yaml).not.toContain('default');
  });

  test('is written so that reading it again gives the same flow', () => {
    const reading = LoneFlow.read(EXAMPLE_FLOW);
    const draft = reading.valid ? reading.flow.draftAmong([]) : null;
    const again = LoneFlow.read(draft?.yaml ?? '');

    expect(again.valid && again.flow.draftAmong([])).toEqual(draft);
    expect(draft?.flow.stages).toHaveLength(5);
  });

  test('writes a text that is shared by two steps out twice, and not as a link between them', () => {
    const reading = LoneFlow.read(`
flows:
  twice:
    name: Twice
    stages:
      - name: Do
        steps:
          - &step { by: agent, name: Do it, guidance: Do the work. }
          - *step
`);

    const yaml = reading.valid ? reading.flow.draftAmong([]).yaml : '';

    expect(yaml).not.toMatch(/[&*]/);
    expect(yaml.match(/guidance: Do the work\./g)).toHaveLength(2);
  });
});

describe('what is not one flow', () => {
  test.each([
    ['no flow', 'flows: {}'],
    ['nothing at all', ''],
    ['only a comment', '# a flow'],
  ])('%s is refused as not being one', (_what, yaml) => {
    expect(LoneFlow.read(yaml)).toMatchObject({
      valid: false,
      problem: { issues: ['flows: write one flow, and not 0'] },
    });
  });
});
