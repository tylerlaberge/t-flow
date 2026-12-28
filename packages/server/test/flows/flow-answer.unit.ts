import { describe, expect, test } from 'vitest';
import { FlowAnswer } from '../../src/flows/flow-answer.js';

const FLOW = 'flows:\n  spike:\n    name: Spike\n';

describe('the flow in an answer of Claude’s', () => {
  test('is the whole answer when it is the YAML alone', () => {
    expect(new FlowAnswer(FLOW).yaml).toBe(FLOW);
  });

  test('is what a block of code holds, whatever is said around it', () => {
    const answer = `Here it is:\n\n\`\`\`yaml\n${FLOW}\`\`\`\n\nAnything else?`;

    expect(new FlowAnswer(answer).yaml).toBe(FLOW);
  });

  test('is the block that holds flows, when another comes first', () => {
    const answer = `\`\`\`sh\nnpm test\n\`\`\`\n\n\`\`\`\n${FLOW}\`\`\`\n`;

    expect(new FlowAnswer(answer).yaml).toBe(FLOW);
  });

  test('keeps a block of code that stands inside a step’s guidance', () => {
    const flow = `${FLOW}    guidance: |\n      Run this:\n      \`\`\`sh\n      npm test\n      \`\`\`\n`;

    expect(new FlowAnswer(`\`\`\`yaml\n${flow}\`\`\``).yaml).toBe(flow);
  });

  test('begins at the word flows when there are words before it and no block', () => {
    expect(new FlowAnswer(`Here it is:\n\n${FLOW}`).yaml).toBe(FLOW);
  });

  test('is the whole answer when nothing in it looks like a flow', () => {
    expect(new FlowAnswer('I cannot help with that.').yaml).toBe('I cannot help with that.');
  });
});
