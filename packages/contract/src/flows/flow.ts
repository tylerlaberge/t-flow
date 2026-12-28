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

/** What the work of a flow is given as: a GitHub issue, or a description in the human's own words. */
export type FlowInput = 'issue' | 'description';

export interface Flow {
  id: string;
  name: string;
  description: string;
  /**
   * Whether new work follows it unless another is picked. In a repository that it is not for, that is the
   * first flow which is.
   */
  default: boolean;
  /** What its work is given as when it is added. */
  input: FlowInput;
  /** The model its work runs with, as the file writes it: `haiku`. `null`: the flow names none. */
  model: string | null;
  /** The repositories it is for, as the file names them: `switchyard`. `null`: every one. */
  repositories: string[] | null;
  stages: Stage[];
}

/** What is wrong with the flows file on disk. */
export interface FlowsProblem {
  message: string;
  /** Each problem, with where it is: `flows.broken.stages[0].steps: ...`. */
  issues: string[];
}

export interface Flows {
  /** The flows file, as it is named to the developer: `~/.t-flow/flows.yaml`. */
  file: string;
  flows: Flow[];
  /** Set when the file on disk is not valid. `flows` is then the last valid reading. */
  problem: FlowsProblem | null;
}
