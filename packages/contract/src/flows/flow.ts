/** Who does a step: the agent, or the human at a gate. */
export type Actor = 'agent' | 'human';

export interface Step {
  id: string;
  name: string;
  by: Actor;
  /** What the agent is told at this step, or what the human judges. */
  guidance: string;
  /** For a human's step: the id of the stage a request for changes returns to. `null`: it cannot go back. */
  changesReturnTo: string | null;
}

export interface Stage {
  id: string;
  name: string;
  steps: Step[];
}

export interface Flow {
  id: string;
  name: string;
  description: string;
  default: boolean;
  stages: Stage[];
}

/** What is wrong with the flows file on disk. */
export interface FlowsProblem {
  message: string;
  /** Each problem, with where it is: `flows.broken.stages[0].steps: ...`. */
  issues: string[];
}

export interface Flows {
  /** The flows file, relative to the repository: `.t-flow/flows.yaml`. */
  file: string;
  flows: Flow[];
  /** Set when the file on disk is not valid. `flows` is then the last valid reading. */
  problem: FlowsProblem | null;
}
