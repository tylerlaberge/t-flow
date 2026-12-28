import type { Flow } from './flow.js';

/** What Claude is asked to write a flow from. */
export interface DescribeFlow {
  /** The flow in the human's own words. */
  description: string;
  /** For a draft the human wants changed: the draft as it is, and what to change in it. */
  revises?: { yaml: string; changes: string };
}

/** A flow Claude wrote that is in no file yet: for the human to look at, change or add. */
export interface FlowDraft {
  /** The flow as it would be written: a flows file that holds this one flow. */
  yaml: string;
  /** The same flow, read as any flow of the file is. */
  flow: Flow;
}

/** A flow to put in the flows file: a draft, as Claude wrote it. */
export interface AddFlow {
  yaml: string;
}
