/** A model an agent can run with, as Claude Code offers it to the account that is signed in. */
export interface Model {
  /** Its exact id, which always means this model: `claude-haiku-5-5`. */
  id: string;
  /** A short name for the newest of its kind, which names this model now: `haiku`. `null`: it has none. */
  alias: string | null;
  /** `Haiku 5.5` */
  name: string;
  /** What it is good for, in a line. */
  description: string;
}

export interface Models {
  /**
   * What an agent runs with when neither its work nor its flow names a model: the one of the
   * settings, or else the one Claude Code picks by itself. `null`: Claude Code did not say.
   */
  default: string | null;
  models: Model[];
}

/** Who named a model: you with the work, its flow, or the settings. */
export type ModelAsker = 'you' | 'flow' | 'settings';

/** The model of a piece of work: the one asked for, and the one its agent runs with. */
export interface WorkModel {
  /** As it was written: an id or an alias. `null`: nobody named one, so Claude Code picks. */
  asked: string | null;
  askedBy: ModelAsker | null;
  /** The id of the model the agent says it runs with. `null` until its first turn. */
  running: string | null;
}
