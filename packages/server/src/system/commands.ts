/** The exit code of a program that took too long and was ended, as a shell says it. */
export const TOOK_TOO_LONG = 124;

/** What running a program came to. `ran: false`: the program is not installed. */
export type CommandResult =
  { ran: true; exitCode: number; stdout: string; stderr: string } | { ran: false };

export interface RunOptions {
  /** The folder to run the program in. */
  cwd: string;
  /** How long it gets, in milliseconds. One that takes longer is ended, and has failed. */
  within: number;
  /** What its environment has besides T-Flow's own. */
  environment?: Record<string, string>;
}

/**
 * How long a program gets that only looks at something. It is generous for a machine that is busy, and
 * short enough that whoever asks is told something: a disk or a network may never answer.
 */
export const A_LOOK_MS = 20_000;

/** How long one gets that writes a whole worktree, or deletes one. */
export const A_LONG_WHILE_MS = 15 * 60_000;

/** Runs the programs T-Flow leans on: git, gh, the browser. */
export abstract class Commands {
  abstract run(
    program: string,
    args: readonly string[],
    options: RunOptions,
  ): Promise<CommandResult>;
}
