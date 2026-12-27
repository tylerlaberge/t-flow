import { describe, expect, test } from 'vitest';
import { timelineOfFlow } from '../../../src/stores/timeline/flow-timeline';
import { WorkTimeline } from '../../../src/stores/timeline/work-timeline';
import { WorkReading } from '../../../src/stores/works/work-reading';
import { githubIssue, quickFix } from '../../fakes/flows';
import { NOON, workAt } from '../../fakes/works';

const timelineOf = (work: ReturnType<typeof workAt>) =>
  new WorkTimeline(new WorkReading(work, NOON)).build();

const nodeNames = (work: ReturnType<typeof workAt>) =>
  timelineOf(work).stages.flatMap((stage) => stage.nodes.map((node) => node.name));

describe('a timeline says where the work stands', () => {
  test('while the agent works', () => {
    const timeline = timelineOf(workAt({ at: 'Implement' }));

    expect(timeline.name).toBe(
      'GitHub issue flow: stage 3 of 5, Develop. Agent working: Implement.',
    );
  });

  test('at a gate, when the agent asks, and when it failed', () => {
    const atGate = workAt({ at: 'Review the tests', state: 'waiting' });
    const asking = workAt({ at: 'Implement', state: 'asking' });
    const failed = workAt({ at: 'Write the plan', state: 'failed' });

    expect(timelineOf(atGate).name).toBe(
      'GitHub issue flow: stage 2 of 5, TDD. Waiting on you: Review the tests.',
    );
    expect(timelineOf(asking).name).toBe(
      'GitHub issue flow: stage 3 of 5, Develop. The agent is asking you a question: Implement.',
    );
    expect(timelineOf(failed).name).toBe(
      'GitHub issue flow: stage 1 of 5, Plan. Failed: Write the plan.',
    );
  });

  test('when the work is done, and which cycle it is from the second on', () => {
    const done = workAt({ flow: quickFix, state: 'done' });
    const secondCycle = workAt({ at: 'Write the plan', cycle: 2 });

    expect(timelineOf(done).name).toBe('Quick fix flow: all 3 stages done.');
    expect(timelineOf(secondCycle).name).toBe(
      'GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan.',
    );
  });
});

describe('a node for every step', () => {
  test('says the step, who does it, its state and how long', () => {
    const work = workAt({ at: 'Review the tests', state: 'waiting' });

    expect(nodeNames(work)).toEqual([
      'Write the plan. Agent. Done in 4m.',
      'Approve the plan. You. Approved after 4m.',
      'Write the tests first. Agent. Done in 4m.',
      'Review the tests. You. Waiting on you 2m.',
      'Implement. Agent. Not started.',
      'Run the code-review agent. Agent. Not started.',
      'Approve the code. You. Not started.',
      'Merge. You. Not started.',
    ]);
  });

  test('draws each as its doer’s shape, in its state', () => {
    const [plan, tdd] = timelineOf(workAt({ at: 'Write the tests first' })).stages;

    expect(plan?.nodes.map((node) => [node.doer, node.stateClass])).toEqual([
      ['agent', 'is-done'],
      ['human', 'is-done'],
    ]);
    expect(tdd?.nodes.map((node) => [node.doer, node.stateClass])).toEqual([
      ['agent', 'is-working'],
      ['human', ''],
    ]);
    expect(plan?.isDone).toBe(true);
    expect(tdd?.isCurrent).toBe(true);
  });

  test('a step of the human’s own that is done is Done, not Approved', () => {
    const names = nodeNames(workAt({ state: 'done' }));

    expect(names.at(-2)).toMatch(/^Approve the code\. You\. Approved/);
    expect(names.at(-1)).toBe('Merge. You. Done.');
  });

  test('takes the shape of any flow', () => {
    const timeline = timelineOf(workAt({ flow: quickFix, at: 'Make the fix' }));

    expect(timeline.name).toBe('Quick fix flow: stage 1 of 3, Fix. Agent working: Make the fix.');
    expect(timeline.stages.map((stage) => stage.nodes.length)).toEqual([1, 2, 1]);
  });
});

describe('after changes were requested', () => {
  const sentBack = workAt({
    at: 'Write the plan',
    cycle: 2,
    sentBack: { from: 'Approve the code', to: 'Plan', inCycle: 1 },
  });

  test('the timeline says where the work was sent back from and to', () => {
    expect(timelineOf(sentBack).sentBack).toBe(
      'Sent back from Approve the code to Plan, in cycle 1.',
    );
  });

  test('the gate that sent it back says so, and the steps between are marked', () => {
    const nodes = timelineOf(sentBack).stages.flatMap((stage) => stage.nodes);
    const gate = nodes.find((node) => node.stepName === 'Approve the code');

    expect(gate?.name).toBe('Approve the code. You. Not started. Changes requested in cycle 1.');
    expect(nodes.map((node) => node.inReturn)).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(nodes[0]?.startsReturn).toBe(true);
    expect(gate?.endsReturn).toBe(true);
  });

  test('work that was never sent back has no such mark', () => {
    expect(timelineOf(workAt({ at: 'Approve the code', state: 'waiting' })).sentBack).toBeNull();
  });
});

describe('the timeline of a flow by itself', () => {
  test('names the flow and each step, with no state', () => {
    const timeline = timelineOfFlow(githubIssue);

    expect(timeline.name).toBe('GitHub issue flow: 5 stages.');
    expect(timeline.stages[0]?.nodes.map((node) => node.name)).toEqual([
      'Write the plan. Agent.',
      'Approve the plan. You.',
    ]);
  });
});
