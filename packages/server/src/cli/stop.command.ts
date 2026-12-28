import { setTimeout as sleep } from 'node:timers/promises';
import { HomeFolder } from '../server/home-folder.js';
import { RunningServer, ServerFinder } from '../server/running-server.js';
import { isAlive, type NotedServer } from '../server/server-file.js';
import { EarlierServer } from '../upgrade/earlier-server.js';
import { type CommandSetting, NOT_RUNNING, type Outcome, repositoryAt } from './command.js';

/** How long a server gets to end its agents and stop. */
const STOPS_WITHIN_MS = 10_000;
const LOOK_EVERY_MS = 50;

/**
 * `t-flow stop`: asks the server to stop, and waits until it has. In a repository where an earlier
 * version still runs, it is that one that stops.
 */
export class StopCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { terminal } = this.setting;
    const running = await this.toStop();
    if (!running) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    process.kill(running.pid, 'SIGTERM');
    for (let waited = 0; isAlive(running.pid); waited += LOOK_EVERY_MS) {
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

  private async toStop(): Promise<NotedServer | null> {
    const { environment, userHome } = this.setting;
    const repository = await repositoryAt(this.setting);
    const earlier = repository && (await new EarlierServer(repository).find());
    if (earlier) return earlier;
    const running = await new ServerFinder(HomeFolder.of(environment, userHome)).find();
    // One that does not answer is stopped as well: that it runs is certain, and it said who it is.
    return running instanceof RunningServer ? running : (running?.noted ?? null);
  }
}
