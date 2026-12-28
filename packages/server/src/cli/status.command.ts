import { ServerFile } from '../server/server-file.js';
import { Repository } from '../workspace/repository.js';
import { type CommandSetting, NOT_RUNNING, type Outcome, openAt } from './command.js';

/** `t-flow status`: says where the repository's server is, if one runs, and what it found wrong. */
export class StatusCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { directory, terminal, commands } = this.setting;
    const repository = await Repository.open(commands, directory);
    const running = await new ServerFile(repository).running();
    if (!running) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    terminal.say(`T-Flow is running at ${running.url}`);
    if (running.openAt) terminal.say(openAt(running.openAt));
    for (const check of running.failedChecks) {
      terminal.say(`A check failed when it started: ${check}`);
    }
    return 0;
  }
}
