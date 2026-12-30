import { HomeFolder } from '../server/home-folder.js';
import { RunningServer, ServerFinder } from '../server/running-server.js';
import { type CommandSetting, NOT_RUNNING, type Outcome, openAt, repositoryAt } from './command.js';

/** `t-flow status`: says where T-Flow runs, if it does, and what it found wrong when it started. */
export class StatusCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const { environment, userHome, terminal } = this.setting;
    const running = await new ServerFinder(HomeFolder.of(environment, userHome)).find();
    if (running === null) {
      terminal.say(NOT_RUNNING);
      return 1;
    }
    if (!(running instanceof RunningServer)) {
      const where = running.noted === null ? '' : ` at ${running.noted.url}`;
      terminal.say(`T-Flow is running${where}, and does not answer. It may only be starting.`);
      return 1;
    }
    const repository = await repositoryAt(this.setting);
    const id = repository && (await running.idAt(repository.gitFolder));
    terminal.say(`T-Flow is running at ${running.url}`);
    terminal.say(openAt(running.addressWithKey(id)));
    for (const check of await running.failedChecks(id)) {
      terminal.say(`A check failed when it started: ${check}`);
    }
    return 0;
  }
}
