import { setTimeout as sleep } from 'node:timers/promises';
import { ServerFile } from '../server/server-file.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import { Repository } from '../workspace/repository.js';
import { type CommandSetting, NOT_RUNNING, type Outcome } from './command.js';

/** How long a server gets to end its agents and stop. */
const STOPS_WITHIN_MS = 10_000;
const LOOK_EVERY_MS = 50;

/** `t-flow stop`: asks the repository's server to stop, and waits until it has. */
export class StopCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { directory, terminal, commands } = this.setting;
    const repository = await Repository.open(commands, directory);
    const folder = new TFlowFolder(repository.root);
    const serverFile = new ServerFile(folder.serverFile, repository.root);
    const running = await serverFile.running();
    if (!running) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    process.kill(running.pid, 'SIGTERM');
    for (let waited = 0; serverFile.isAlive(running.pid); waited += LOOK_EVERY_MS) {
      if (waited >= STOPS_WITHIN_MS) {
        terminal.complain(
          `T-Flow at ${running.url} did not stop in ${STOPS_WITHIN_MS / 1000} seconds.`,
        );
        return 1;
      }
      await sleep(LOOK_EVERY_MS);
    }
    terminal.say(`Stopped T-Flow at ${running.url}`);
    return 0;
  }
}
