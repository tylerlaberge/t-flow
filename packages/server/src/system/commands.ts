/** What running a program came to. `ran: false`: the program is not installed. */
export type CommandResult =
  { ran: true; exitCode: number; stdout: string; stderr: string } | { ran: false };

export interface RunOptions {
  /** The folder to run the program in. */
  cwd: string;
  /** What its environment holds besides T-Flow's own. */
  environment?: Readonly<Record<string, string>>;
}

/** Runs the programs T-Flow leans on: git, gh, the browser. */
export abstract class Commands {
  abstract run(
    program: string,
    args: readonly string[],
    options: RunOptions,
  ): Promise<CommandResult>;
}
