import { execFile } from 'node:child_process';
import { type CommandResult, Commands, type RunOptions } from './commands.js';

const MOST_OUTPUT_BYTES = 32 * 1024 * 1024;

/** Runs each program as a child process and waits for it to end. */
export class ChildProcessCommands extends Commands {
  run(program: string, args: readonly string[], options: RunOptions): Promise<CommandResult> {
    return new Promise((resolve) => {
      execFile(
        program,
        [...args],
        {
          cwd: options.cwd,
          maxBuffer: MOST_OUTPUT_BYTES,
          env: { ...process.env, ...options.environment },
        },
        (error, stdout, stderr) => {
          if (error?.code === 'ENOENT') {
            resolve({ ran: false });
            return;
          }
          const exitCode = error ? (typeof error.code === 'number' ? error.code : 1) : 0;
          resolve({ ran: true, exitCode, stdout, stderr });
        },
      );
    });
  }
}
