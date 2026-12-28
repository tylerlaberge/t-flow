import { ServerFile } from '../server/server-file.js';
import { StateFolder } from '../server/state-folder.js';
import { Repository } from '../workspace/repository.js';
import { type CommandSetting, NOT_RUNNING, type Outcome } from './command.js';

/** `t-flow status`: says where the repository's server is, if one is running. */
export class StatusCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { directory, terminal, commands } = this.setting;
    const repository = await Repository.open(commands, directory);
    const state = new StateFolder(repository.gitFolder);
    const running = await new ServerFile(state.serverFile, repository).running();
    if (!running) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    terminal.say(`T-Flow is running at ${running.url}`);
    return 0;
  }
}
