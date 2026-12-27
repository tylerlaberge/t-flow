import type { Flow } from '@t-flow/contract';
import { FlowShape } from '../flows/flow-shape';
import { doerName, Timeline } from './timeline';

/** The timeline of a flow by itself, as the Flows view and the flow picker draw it: no progress. */
export function timelineOfFlow(flow: Flow): Timeline {
  const stages = flow.stages.map((stage) => ({
    key: stage.id,
    name: stage.name,
    isDone: false,
    isCurrent: false,
    nodes: stage.steps.map((step) => ({
      key: step.id,
      stepName: step.name,
      doer: step.by,
      stateClass: '',
      name: `${step.name}. ${doerName(step.by)}.`,
      meta: null,
      href: null,
      inReturn: false,
      startsReturn: false,
      endsReturn: false,
    })),
  }));
  return new Timeline(`${flow.name} flow: ${new FlowShape(flow).stageCount}.`, stages);
}
