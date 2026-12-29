import type { Flow, Work, WorkState } from '@t-flow/contract';
import { timelineOfFlow } from '../../../src/stores/timeline/flow-timeline';
import type { Timeline, TimelineNode } from '../../../src/stores/timeline/timeline';
import { WorkTimeline } from '../../../src/stores/timeline/work-timeline';
import { WorkReading } from '../../../src/stores/works/work-reading';
import { githubIssue, quickFix } from '../../fakes/flows';
import { NOON, workAt } from '../../fakes/works';

const FLOWS: readonly Flow[] = [githubIssue, quickFix];

const STATES: readonly WorkState[] = ['working', 'waiting', 'asking', 'failed', 'done'];

function flowCalled(name: string): Flow {
  const flow = FLOWS.find((one) => one.name === name);
  if (!flow) throw new Error(`There is no flow "${name}".`);
  return flow;
}

/** The state that a scenario writes as a word. */
function stateCalled(word: string): WorkState {
  const state = STATES.find((one) => one === word);
  if (state === undefined) throw new Error(`Work is never "${word}" here.`);
  return state;
}

/** A piece of work, or a flow alone, and the timeline that is drawn of it at noon. */
export class DrawnTimeline {
  private work: Work | null = null;
  private flow: Flow | null = null;

  /** Work that stands at a step: those before it took four minutes each, and it began two minutes ago. */
  standsAt(step: string, state: string, flow = githubIssue.name): void {
    this.work = workAt({ at: step, state: stateCalled(state), flow: flowCalled(flow) });
  }

  isDone(flow: string): void {
    this.work = workAt({ state: 'done', flow: flowCalled(flow) });
  }

  wasSentBack(from: string, to: string, inCycle: number): void {
    if (this.work === null) throw new Error('No step before this one says what the work is.');
    this.work = { ...this.work, cycle: inCycle + 1, sentBack: { from, to, inCycle } };
  }

  isOfTheFlow(name: string): void {
    this.flow = flowCalled(name);
  }

  get timeline(): Timeline {
    if (this.flow !== null) return timelineOfFlow(this.flow);
    if (this.work === null) throw new Error('No step before this one says what is drawn.');
    return new WorkTimeline(new WorkReading(this.work, NOON)).build();
  }

  get nodes(): TimelineNode[] {
    return this.timeline.stages.flatMap((stage) => stage.nodes);
  }
}
