import { HomeFolder } from '../server/home-folder.js';
import { SettingsFile } from '../settings/settings-file.js';
import type { CommandSetting, Outcome } from './command.js';

/** `t-flow settings`: prints the developer's settings, the defaults included. */
export class SettingsCommand {
  constructor(private readonly setting: CommandSetting) {}

  async run(): Promise<Outcome> {
    const home = HomeFolder.of(this.setting.environment, this.setting.userHome);
    const file = new SettingsFile(home);
    for (const line of file.describe(await file.read())) this.setting.terminal.say(line);
    return 0;
  }
}
