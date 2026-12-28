import { CannotStart } from '../errors/cannot-start.js';
import { HomeFolder } from '../server/home-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import { SettingsFile } from '../settings/settings-file.js';
import { Repository } from '../workspace/repository.js';
import type { CommandSetting, Outcome } from './command.js';

/** `t-flow settings`: prints the developer's settings, the defaults included. */
export class SettingsCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const home = HomeFolder.of(this.setting.environment, this.setting.userHome);
    const file = new SettingsFile(home, new TFlowFolder(await this.root()));
    for (const line of file.describe(await file.read())) this.setting.terminal.say(line);
    return 0;
  }

  /** The repository's top folder, or the folder itself where there is no repository yet. */
  private async root(): Promise<string> {
    try {
      return (await Repository.open(this.setting.commands, this.setting.directory)).root;
    } catch (error) {
      if (error instanceof CannotStart) return this.setting.directory;
      throw error;
    }
  }
}
