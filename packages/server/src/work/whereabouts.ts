import { FlowCourse } from '../flows/flow-course.js';
import type { WorkRecord } from './work-record.js';

/** Where a piece of work is in its flow, by name: what each line of its transcript carries. */
export class Whereabouts {
  readonly cycle: number;
  readonly stage: string | null;
  readonly step: string | null;

  constructor(record: WorkRecord) {
    const place = record.position === null ? null : new FlowCourse(record.flow).at(record.position);
    this.cycle = record.cycle;
    this.stage = place?.stage.name ?? null;
    this.step = place?.step.name ?? null;
  }
}
