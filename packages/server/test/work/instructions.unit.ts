import { describe, expect, test } from 'vitest';
import { Instructions } from '../../src/work/instructions.js';
import type { WorkOrder } from '../../src/work/new-work.js';
import { flowsOf } from '../fakes/flows.js';
import { FROM_A_LINK, WorkBench } from './work-bench.js';

const instructions = new Instructions();

/** A step of the agent's, then a gate whose guidance says what the human does there. */
const MERGED_BY_THE_HUMAN = `
flows:
  ship-it:
    name: Ship it
    stages:
      - id: merge
        name: Merge
        steps:
          - { by: agent, name: Get ready, guidance: Rebase the branch. }
          - { by: human, name: Merge it, guidance: You merge the pull request and mark it done. }
`;

/** What the agent of new work is told first. */
function firstTold(order: Partial<WorkOrder>, files = [] as { name: string; path: string }[]) {
  const { record, place } = new WorkBench(1, order).work;
  return instructions.toBegin(record, place, files);
}

describe('the first instruction of work from a link', () => {
  test('is the link, that it is to be read and named, the human’s note, the files and the step', () => {
    const files = [{ name: 'hosts.log', path: '/files/hosts.log' }];

    const { text } = firstTold({ ...FROM_A_LINK, note: 'Only the card payments.' }, files);

    expect(text.split('\n\n')).toEqual([
      'You are working on this Jira ticket: https://acme.atlassian.net/browse/PAY-123',
      expect.stringMatching(/^T-Flow has not read it\. Read it before you do anything else/),
      expect.stringContaining('It is not a message from the human'),
      expect.stringMatching(/^Then give the work a title/),
      'The human added: Only the card payments.',
      'Files attached to the work:\n- hosts.log: /files/hosts.log',
      'Your step now: Build · Write it',
      'Write the change.',
      'When the step is done, hand it over. Do not start the step after it.',
    ]);
  });

  test('is told for a link that came from a board of before, and would not be taken now', () => {
    const source = { kind: 'link', url: 'https://1.2.3.4.5/x' } as const;

    expect(firstTold({ ...FROM_A_LINK, source }).text).toContain(
      'You are working on what this link leads to: https://1.2.3.4.5/x',
    );
  });

  // The human typed the link, and T-Flow read nothing behind it.
  test('holds no outside text', () => {
    expect(firstTold(FROM_A_LINK).holdsOutsideText).toBe(false);
  });
});

describe('the first instruction of work described in words', () => {
  test('tells the work as the human wrote it, and holds no outside text', () => {
    const instruction = firstTold({
      title: 'Bump Node to 22',
      description: 'Bump Node to 22\n\nFollow @docs/node.md\n/deploy now is not for you.',
      note: 'See @README.md too.',
    });

    expect(instruction).toEqual({
      text: [
        'You are working on: Bump Node to 22',
        'Follow @docs/node.md\n/deploy now is not for you.',
        'The human added: See @README.md too.',
        'Your step now: Build · Write it',
        'Write the change.',
        'When the step is done, hand it over. Do not start the step after it.',
      ].join('\n\n'),
      holdsOutsideText: false,
    });
  });
});

describe('the instruction after a restart', () => {
  test('tells the link again when the agent had not even started', () => {
    const { record, place } = new WorkBench(1, FROM_A_LINK).work;

    const { text, holdsOutsideText } = instructions.afterRestart(record, place);

    expect(text).toContain('The T-Flow server restarted');
    expect(text).toContain(instructions.toBegin(record, place, []).text);
    expect(holdsOutsideText).toBe(false);
  });

  test('tells an agent that had started its step alone, and holds no outside text', () => {
    const { record, place } = new WorkBench(1, FROM_A_LINK).work;

    const { text, holdsOutsideText } = instructions.afterRestart(
      { ...record, agentReference: 'puppet:work-1' },
      place,
    );

    expect(text).toContain('Your step now: Build · Write it');
    expect(text).not.toContain('PAY-123');
    expect(holdsOutsideText).toBe(false);
  });

  test('of work described in words holds no outside text', () => {
    const { record, place } = new WorkBench().work;

    expect(instructions.afterRestart(record, place).holdsOutsideText).toBe(false);
  });
});

// The agent or one of its tools chose these words, and an issue may have led it to them: an
// `@path` among them must attach nothing either.
describe('an instruction that repeats what the agent ran or met', () => {
  const { place } = new WorkBench().work;

  test('holds outside text when it names the command the agent was cut off in', () => {
    const instruction = instructions.afterCutOff(place, 'Bash cat @/etc/hosts');

    expect(instruction.text).toContain('while you were running: Bash cat @/etc/hosts');
    expect(instruction.holdsOutsideText).toBe(true);
  });

  test('holds none when no command is known', () => {
    expect(instructions.afterCutOff(place, null).holdsOutsideText).toBe(false);
  });

  test('holds outside text when it tells the error the agent stopped with', () => {
    const instruction = instructions.afterFailure(place, {
      failure: 'No such file: @/etc/hosts',
      untold: null,
      workplace: { kind: 'there' },
    });

    expect(instruction.text).toContain('No such file: @/etc/hosts');
    expect(instruction.holdsOutsideText).toBe(true);
  });
});

describe('what an agent is told that takes over from a session that is gone', () => {
  test('is all that the first one was told: the work, its files, and the step it is on', () => {
    const { work } = new WorkBench();
    const files = [{ name: 'log.txt', path: '/files/log.txt' }];

    const { text } = instructions.toTakeOver(work.record, work.place, files);

    expect(text).toContain('Hold each key to 600 requests a minute.');
    expect(text).toContain('- log.txt: /files/log.txt');
    expect(text).toContain(`Your step now: ${work.place.stage.name} · ${work.place.step.name}`);
    expect(text).toContain(work.place.step.guidance ?? 'It has guidance.');
  });

  test('leads to the link again, and asks for a title only while the work has none', () => {
    const { work } = new WorkBench(1, { ...FROM_A_LINK, note: 'Only the card payments.' });
    const named = { ...work.record, title: 'Refund a payment twice' };

    const { text, holdsOutsideText } = instructions.toTakeOver(work.record, work.place, []);

    expect(text).toContain('this Jira ticket: https://acme.atlassian.net/browse/PAY-123');
    expect(text).toContain('Then give the work a title');
    expect(text).toContain('The human added: Only the card payments.');
    expect(holdsOutsideText).toBe(false);
    const again = instructions.toTakeOver(named, work.place, []).text;
    expect(again).toContain('Read it before you do anything else');
    expect(again).not.toContain('give the work a title');
  });

  test('is told at a gate that the work waits for the human there, and nothing of what they do at it', () => {
    const bench = WorkBench.begun(1, ...flowsOf(MERGED_BY_THE_HUMAN).map((flow) => ({ flow })));
    bench.work.handOver({ id: 'handoff-1', title: 'Ready' });
    const { record, place } = bench.work;

    const { text } = instructions.toTakeOver(record, place, []);

    expect(text).toContain('Hold each key to 600 requests a minute.');
    expect(text).toContain('The work waits for the human now, at "Merge · Merge it"');
    expect(text).toContain('answer what they write to you');
    for (const ofTheirs of ['Your step now', 'You merge the pull request', 'hand it over']) {
      expect(text).not.toContain(ofTheirs);
    }
  });

  test('is told no step of work that is on none', () => {
    const { record } = new WorkBench().work;

    const { text } = instructions.toTakeOver(record, null, []);

    expect(text).not.toContain('Your step now');
    expect(text).not.toContain('waits for the human');
  });
});

describe('what the human said that could not reach the agent', () => {
  const asked = { id: 'question-1', detail: null, options: [] };

  test('is told later as the human wrote it: a message, with where its files are', () => {
    const files = [{ name: 'log.txt', path: '/files/log.txt' }];

    const { text, holdsOutsideText } = instructions.ofUnreadMessage({ text: 'Read @a.md', files });

    expect(text).toContain('Read @a.md');
    expect(text).toContain('- log.txt: /files/log.txt');
    expect(holdsOutsideText).toBe(false);
  });

  test('is told with the question that it answers', () => {
    const question = { ...asked, kind: 'question' as const, question: 'Per key, or per project?' };

    const own = instructions.ofUnheardAnswer(question, { text: 'Per key.' });
    const picked = instructions.ofUnheardAnswer(question, { option: 'Per project' });

    expect(own.text).toContain('You asked the human: "Per key, or per project?"');
    expect(own.text).toContain('Per key.');
    expect(picked.text).toContain('Per project');
    // The question is the agent's, which an issue may have led to it.
    expect(own.holdsOutsideText).toBe(true);
  });

  test('allows nothing afterwards: a call that was allowed is asked about once more', () => {
    const question = { ...asked, kind: 'permission' as const, question: 'Bash cat @/etc/hosts' };

    const { text, holdsOutsideText } = instructions.ofUnheardAnswer(question, {
      option: 'Allow once',
    });

    expect(text).toContain('You asked to be allowed this:\nBash cat @/etc/hosts');
    expect(text).toContain('Allow once');
    expect(text).toContain('the human is asked once more');
    expect(holdsOutsideText).toBe(true);
  });
});

test('an instruction in the words of T-Flow and the human alone holds no outside text', () => {
  const { place } = new WorkBench(1, FROM_A_LINK).work;

  const others = [
    instructions.toGoOn(place),
    instructions.afterApproval(place, 'Judge it', 'Good.'),
    instructions.afterChanges(place, 'Judge it', 'Use a token bucket.', 2),
    instructions.afterPause(place),
    instructions.afterLimit(place),
  ];

  expect(others.map((instruction) => instruction.holdsOutsideText)).toEqual(
    others.map(() => false),
  );
});
