import { HomeFolder } from '../server/home-folder.js';
import { RunningServer, ServerFinder } from '../server/running-server.js';
import { EarlierServer } from '../upgrade/earlier-server.js';
import type { Repository } from '../workspace/repository.js';
import { type CommandSetting, NOT_RUNNING, type Outcome, openAt, repositoryAt } from './command.js';

/** `t-flow status`: says where T-Flow runs, if it does, and what it found wrong when it started. */
export class StatusCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { environment, userHome, terminal } = this.setting;
    const repository = await repositoryAt(this.setting);
    const home = HomeFolder.of(environment, userHome);
    const running = await new ServerFinder(home).find();
    if (running === null) return this.sayEarlier(repository, home);
    if (!(running instanceof RunningServer)) {
      const where = running.noted === null ? '' : ` at ${running.noted.url}`;
      terminal.say(`T-Flow is running${where}, and does not answer. It may only be starting.`);
      return 1;
    }
    const id = repository && (await running.idAt(repository.gitFolder));
    terminal.say(`T-Flow is running at ${running.url}`);
    terminal.say(openAt(running.addressWithKey(id)));
    for (const check of await running.failedChecks(id)) {
      terminal.say(`A check failed when it started: ${check}`);
    }
    return 0;
  }

  /** Where no T-Flow runs, an earlier version may, for this repository alone. */
  private async sayEarlier(repository: Repository | null, home: HomeFolder): Promise<Outcome> {
    const { terminal, commands } = this.setting;
    const earlier = repository && (await new EarlierServer(repository, home, commands).find());
    if (!earlier) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    terminal.say(`T-Flow is running at ${earlier.url}`);
    terminal.say(
      'It is an earlier version, for this repository alone. Run t-flow stop here, then t-flow start.',
    );
    return 0;
  }
}
