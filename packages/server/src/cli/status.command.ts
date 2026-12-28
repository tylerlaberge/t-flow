import { ServerFile } from '../server/server-file.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import { Repository } from '../workspace/repository.js';
import { type CommandSetting, NOT_RUNNING, type Outcome } from './command.js';

/** `t-flow status`: says where the repository's server is, if one is running. */
export class StatusCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { directory, terminal, commands } = this.setting;
    const repository = await Repository.open(commands, directory);
    const folder = new TFlowFolder(repository.root);
    const running = await new ServerFile(folder.serverFile, repository.root).running();
    if (!running) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    terminal.say(`T-Flow is running at ${running.url}`);
    return 0;
  }
}
