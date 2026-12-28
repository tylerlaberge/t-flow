import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { type CommandResult, Commands, type RunOptions, TOOK_TOO_LONG } from './commands.js';

const MOST_OUTPUT_BYTES = 32 * 1024 * 1024;

/** Runs each program as a child process and waits for it to end, or for its time to be up. */
export class ChildProcessCommands extends Commands {
  run(program: string, args: readonly string[], options: RunOptions): Promise<CommandResult> {
    const { cwd, within, environment } = options;
    const env = { ...process.env, ...environment };
    return new Promise((resolve) => {
      let tooLong: NodeJS.Timeout | undefined;
      const child = execFile(
        program,
        [...args],
        { cwd, env, maxBuffer: MOST_OUTPUT_BYTES },
        (error, stdout, stderr) => {
          clearTimeout(tooLong);
          if (error?.code === 'ENOENT') {
            // The same word for a program that is not there and for a folder to run it in.
            resolve(
              existsSync(cwd)
                ? { ran: false }
                : { ran: true, exitCode: 1, stdout: '', stderr: `There is no folder ${cwd}.` },
            );
            return;
          }
          const exitCode = error ? (typeof error.code === 'number' ? error.code : 1) : 0;
          resolve({ ran: true, exitCode, stdout, stderr });
        },
      );
      tooLong = setTimeout(() => {
        // Answered at once: a program that waits for a disk may not even hear that it is killed.
        resolve({
          ran: true,
          exitCode: TOOK_TOO_LONG,
          stdout: '',
          stderr: `${program} ${args[0] ?? ''} did not end in ${Math.round(within / 1000)} seconds.`,
        });
        child.kill('SIGKILL');
      }, within);
    });
  }
}
