import type { StepProgress } from '@t-flow/contract';
import { FlowCourse } from '../flows/flow-course.js';
import type { WorkRecord } from './work-record.js';

/**
 * How far a piece of work has come in its current cycle: each step of its flow is done, is the
 * one the work is on, or is still to do.
 */
export class Progress {
  constructor(private readonly work: WorkRecord) {}

  get steps(): StepProgress[] {
    const { position, state, stepTimes } = this.work;
    return new FlowCourse(this.work.flow).places.map(({ index, stage, step }) => {
      const isDone = position === null || index < position;
      const times = stepTimes[index] ?? null;
      return {
        stage: stage.name,
        step: step.name,
        by: step.by,
        state: isDone ? 'done' : index === position ? state : 'not-started',
        startedAt: times?.startedAt ?? null,
        endedAt: times?.endedAt ?? null,
      };
    });
  }
}
