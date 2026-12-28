import { setTimeout as sleep } from 'node:timers/promises';
import { HomeFolder } from '../server/home-folder.js';
import { ProcessLook } from '../server/process-look.js';
import { RunningServer, ServerFinder } from '../server/running-server.js';
import { isAlive } from '../server/server-file.js';
import { EarlierServer, type FoundEarlier } from '../upgrade/earlier-server.js';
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
    if (!running.isCertain) {
      terminal.complain(
        [
          `T-Flow at ${running.url} was not stopped. It says that it is process ${running.pid}, and T-Flow could not`,
          'make sure of that. If it is, end it yourself:',
          `  kill ${running.pid}`,
        ].join('\n'),
      );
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

  private async toStop(): Promise<FoundEarlier | null> {
    const { environment, userHome, commands } = this.setting;
    const repository = await repositoryAt(this.setting);
    const home = HomeFolder.of(environment, userHome);
    const earlier = repository && (await new EarlierServer(repository, home, commands).find());
    if (earlier) return earlier;
    const running = await new ServerFinder(home).find();
    // One that knows the key and answers wrote the note itself.
    if (running instanceof RunningServer) {
      return { pid: running.pid, url: running.url, isCertain: true };
    }
    const noted = running?.noted;
    if (!noted) return null;
    // One that does not answer is stopped as well, if it is the one that has the board open.
    const isCertain = await new ProcessLook(commands, home.path).hasOpen(noted.pid, home.lockFile);
    return { ...noted, isCertain };
  }
}
