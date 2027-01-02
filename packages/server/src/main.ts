import { homedir } from 'node:os';
import { CommandLine } from './cli/command-line.js';
import { ProcessTerminal } from './cli/terminal.js';
import { ErrorLog } from './errors/error-log.js';
import { ChildProcessCommands } from './system/child-process-commands.js';
import { SystemClock } from './system/clock.js';
import { RandomIds } from './system/id-generator.js';
import { StderrLog } from './system/log.js';

// The entry of the `t-flow` command: it gives the command line the real machine, and ends the
// process with what the command came to, unless the command stays up to serve.

const clock = new SystemClock();
const ids = new RandomIds();
const log = new ErrorLog(new StderrLog(), clock, ids);
// It may be shut, or a file on a disk that is full. The app has the error all the same, and Node would end the
// server, with every agent, for the line that could not be written.
process.stderr.on('error', () => undefined);
// A server keeps its agents' work going: one stray failure is told, and does not end them all.
process.on('unhandledRejection', (reason) =>
  log.error('T-Flow hit an error nobody handled.', reason),
);

const commands = new ChildProcessCommands();
const commandLine = new CommandLine(
  {
    directory: process.cwd(),
    environment: process.env,
    userHome: homedir(),
    terminal: new ProcessTerminal(),
    commands,
  },
  { commands, clock, ids, log },
);

try {
  const outcome = await commandLine.run(process.argv.slice(2));
  if (outcome !== 'serving') process.exit(outcome);
} catch (error) {
  log.error('T-Flow failed.', error);
  process.exit(1);
}
