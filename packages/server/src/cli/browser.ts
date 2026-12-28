import { A_LOOK_MS, type Commands } from '../system/commands.js';

/** The program that opens an address in the developer's browser, on each kind of machine. */
const OPENER: Partial<Record<NodeJS.Platform, { program: string; args: string[] }>> = {
  darwin: { program: 'open', args: [] },
  win32: { program: 'cmd', args: ['/c', 'start', ''] },
  linux: { program: 'xdg-open', args: [] },
};

/** The developer's browser, to open the app in when T-Flow starts. */
export class Browser {
  constructor(
    private readonly commands: Commands,
    private readonly directory: string,
  ) {}

  /** Opens the address. A machine with no way to open one is left alone: the address was printed. */
  async open(url: string): Promise<void> {
    const opener = OPENER[process.platform];
    if (opener)
      await this.commands.run(opener.program, [...opener.args, url], {
        cwd: this.directory,
        within: A_LOOK_MS,
      });
  }
}
