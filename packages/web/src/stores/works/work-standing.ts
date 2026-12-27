import type { StepState, WorkState } from '@t-flow/contract';

/** How one state of a piece of work is said and drawn. */
export interface Standing {
  /** In a sentence about the work: "Agent working: Implement." */
  phrase: string;
  /** The name of the mark at a row's edge. */
  markName: string;
  /** The class that draws a node in this state. */
  nodeClass: string;
  /** The word in the line over the session. */
  sessionWord: string;
}

export const STANDINGS: Record<WorkState, Standing> = {
  queued: { phrase: 'Queued', markName: 'Queued', nodeClass: 'is-queued', sessionWord: 'queued' },
  working: {
    phrase: 'Agent working',
    markName: 'Agent working',
    nodeClass: 'is-working',
    sessionWord: 'working',
  },
  waiting: {
    phrase: 'Waiting on you',
    markName: 'Waiting on you at a gate',
    nodeClass: 'is-waiting',
    sessionWord: 'waiting on you',
  },
  asking: {
    phrase: 'The agent is asking you a question',
    markName: 'The agent is asking you a question',
    nodeClass: 'is-asking',
    sessionWord: 'asking you',
  },
  paused: {
    phrase: 'Paused by you',
    markName: 'Paused by you',
    nodeClass: 'is-paused',
    sessionWord: 'paused',
  },
  interrupted: {
    phrase: 'Interrupted when the server stopped',
    markName: 'Interrupted when the server stopped',
    nodeClass: 'is-interrupted',
    sessionWord: 'interrupted',
  },
  failed: { phrase: 'Failed', markName: 'Failed', nodeClass: 'is-failed', sessionWord: 'failed' },
  done: { phrase: 'Done', markName: 'Done', nodeClass: 'is-done', sessionWord: 'done' },
};

/** The class that draws a step's node. A step not started has none: a hollow outline. */
export function nodeClassOf(state: StepState): string {
  return state === 'not-started' ? '' : STANDINGS[state].nodeClass;
}
