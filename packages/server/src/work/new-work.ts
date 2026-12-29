import type { Flow, WorkLink, WorkSource } from '@t-flow/contract';
import { FlowCourse } from '../flows/flow-course.js';
import type { Clock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Workspace } from '../workspace/workspace.js';
import type { WorkRecord } from './work-record.js';

/** What a piece of work is when it is asked for: its words, and where they came from. */
export interface WorkOrder {
  /** The id of the repository it is for. */
  repository: string;
  title: string;
  description: string;
  /** What the human added for the agent. */
  note: string | null;
  source: WorkSource;
  /** What it is linked to from the start. */
  links: WorkLink[];
  /** The flow it will follow, as it is now. */
  flow: Flow;
  /** The model the human picked for its agent. `null`: they picked none. */
  modelPicked: string | null;
}

/** Makes the record of a piece of work as it is the moment it is added: nothing has happened to it yet. */
export class NewWork {
  constructor(
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  record(order: WorkOrder, workspace: Workspace): WorkRecord {
    return {
      id: this.ids.next(),
      ...order,
      state: 'queued',
      cycle: 1,
      position: 0,
      stepTimes: new FlowCourse(order.flow).places.map(() => null),
      sentBack: null,
      gateHandoff: null,
      question: null,
      briefing: null,
      notice: null,
      failure: null,
      said: null,
      command: null,
      resumed: false,
      planLimit: null,
      overLimit: false,
      queueTicket: null,
      ...workspace,
      modelRunning: null,
      usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
      context: null,
      agentReference: null,
      addedAt: this.clock.timestamp(),
      doneAt: null,
      needsYouSince: null,
    };
  }
}
