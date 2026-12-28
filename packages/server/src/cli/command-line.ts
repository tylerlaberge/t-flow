import { parseArgs } from 'node:util';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import type { Machine } from '../server/t-flow-server.js';
import { type CommandSetting, NOT_RUNNING, type Outcome } from './command.js';
import { SettingsCommand } from './settings.command.js';
import { StartCommand } from './start.command.js';
import { StatusCommand } from './status.command.js';
import { StopCommand } from './stop.command.js';

const USAGE = `T-Flow runs several Claude Code agents through staged work, with you at every gate.

Run it in a git repository:
  t-flow start [--port <number>] [--no-open]   start the server, and open the app
               [--allow-bypass]                let agents run with no permission checks,
                                               when the settings say bypass
  t-flow status                                say where the server is, the address with its key,
                                               and which checks failed when it started
  t-flow stop                                  stop the server
  t-flow settings                              print the settings in force`;

const Port = z.coerce.number({ error: '--port takes a number' }).int().min(0).max(65_535);

/** The `t-flow` command: reads what was typed, and runs the command it names. */
export class CommandLine {
  constructor(
    private readonly setting: CommandSetting,
    private readonly machine: Machine,
  ) {}

  /** Runs what was typed after `t-flow`. A reason not to start is said, and ends with 1. */
  async run(typed: readonly string[]): Promise<Outcome> {
    const [command, ...rest] = typed;
    try {
      return await this.dispatch(command, rest);
    } catch (error) {
      if (!(error instanceof CannotStart)) throw error;
      // Outside a repository there is no server to speak of: status and stop say just that.
      if (command === 'status' || command === 'stop') this.setting.terminal.say(NOT_RUNNING);
      else this.setting.terminal.complain(error.message);
      return 1;
    }
  }

  private dispatch(command: string | undefined, rest: string[]): Promise<Outcome> {
    switch (command) {
      case 'start':
        return new StartCommand(this.setting, this.machine).run(this.startOptions(rest));
      case 'status':
        return new StatusCommand(this.setting).run();
      case 'stop':
        return new StopCommand(this.setting).run();
      case 'settings':
        return new SettingsCommand(this.setting).run();
      case undefined:
      case 'help':
      case '--help':
        this.setting.terminal.say(USAGE);
        return Promise.resolve(0);
      default:
        this.setting.terminal.complain(`T-Flow has no command "${command}".\n\n${USAGE}`);
        return Promise.resolve(2);
    }
  }

  private startOptions(args: string[]) {
    try {
      const { values } = parseArgs({
        args,
        options: {
          port: { type: 'string' },
          open: { type: 'boolean', default: true },
          'allow-bypass': { type: 'boolean', default: false },
        },
        allowNegative: true,
      });
      return {
        port: values.port === undefined ? null : Port.parse(values.port),
        open: values.open,
        allowsBypass: values['allow-bypass'],
      };
    } catch (error) {
      const why = error instanceof z.ZodError ? error.issues[0]?.message : String(error);
      throw new CannotStart(
        `${why ?? 'Those options are not ones t-flow start takes.'}\n\n${USAGE}`,
      );
    }
  }
}
