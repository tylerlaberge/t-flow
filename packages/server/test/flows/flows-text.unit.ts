import { describe, expect, test } from 'vitest';
import { FlowsText } from '../../src/flows/flows-text.js';
import { LoneFlow } from '../../src/flows/lone-flow.js';
import { flowsOf } from '../fakes/flows.js';

const reading = LoneFlow.read(`
flows:
  spike:
    name: Spike
    stages:
      - name: Try it
        steps:
          - by: agent
            name: Try it
            guidance: |
              Try the quickest thing.

              Say what you learned.
`);
if (!reading.valid) throw new Error('The flow of these tests did not read.');
const spike = reading.flow;

const TINY = `  tiny:
    name: Tiny   # the small one
    stages:
      - name: Do
        steps: [{ by: agent, name: Do it, guidance: Do the work. }]
`;

const idsIn = (text: string) => flowsOf(text).map((flow) => flow.id);

describe('putting a flow into a flows file', () => {
  test('goes after the last flow, a line between them, and changes nothing before it', () => {
    const file = `# Ours.\nflows:\n${TINY}`;

    const text = new FlowsText(file).with('spike', spike);

    expect(text.startsWith(`${file}\n  spike:\n    name: Spike\n`)).toBe(true);
    expect(idsIn(text)).toEqual(['tiny', 'spike']);
  });

  test('is as far in as the flows that are there', () => {
    const file = `flows:\n${TINY.replace(/^ {2}/gm, '      ')}`;

    const text = new FlowsText(file).with('spike', spike);

    expect(text).toContain('\n      spike:\n        name: Spike\n');
    expect(idsIn(text)).toEqual(['tiny', 'spike']);
  });

  test('keeps the lines of a long text, an empty one among them', () => {
    const text = new FlowsText(`flows:\n${TINY}`).with('spike', spike);

    expect(flowsOf(text)[1]?.stages[0]?.steps[0]?.guidance).toBe(
      'Try the quickest thing.\n\nSay what you learned.',
    );
  });

  test('stays among the flows when something else comes after them', () => {
    const file = `flows:\n${TINY}\nnotes: Ask Dana first.\n`;

    const text = new FlowsText(file).with('spike', spike);

    expect(idsIn(text)).toEqual(['tiny', 'spike']);
    expect(text).toContain('\nnotes: Ask Dana first.\n');
    expect(text).toContain('# the small one');
  });

  test('a file that does not end its last line is no trouble', () => {
    const text = new FlowsText(`flows:\n${TINY.trimEnd()}`).with('spike', spike);

    expect(idsIn(text)).toEqual(['tiny', 'spike']);
  });

  test('flows written in braces stay, and so do the comments', () => {
    const file =
      '# Ours.\nflows: { tiny: { name: Tiny, stages: [{ name: Do, steps: [{ by: human, name: Do }] }] } }\n';

    const text = new FlowsText(file).with('spike', spike);

    expect(text).toContain('# Ours.');
    expect(idsIn(text)).toEqual(['tiny', 'spike']);
  });
});

describe('the first flow of a flows file', () => {
  test.each([
    ['no file', null],
    ['an empty file', '\n'],
  ])('with %s, how a flow is written stands above it', (_what, file) => {
    const text = new FlowsText(file).with('spike', spike);

    expect(text).toMatch(/^# Your flows, for every repository/);
    expect(idsIn(text)).toEqual(['spike']);
  });

  test.each([
    ['only comments', '# Ours.\n# Ask Dana first.\n'],
    ['flows: {}', '# Ours.\n# Ask Dana first.\nflows: {}\n'],
    ['nothing after the word flows', '# Ours.\n# Ask Dana first.\nflows:\n'],
  ])('with %s, the comments that were there stay above it', (_what, file) => {
    const text = new FlowsText(file).with('spike', spike);

    expect(text.startsWith('# Ours.\n# Ask Dana first.\n')).toBe(true);
    expect(text).not.toContain('# The flows of this repository');
    expect(idsIn(text)).toEqual(['spike']);
  });
});
