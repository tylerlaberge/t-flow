import { KeyFile } from '../access/key-file.js';
import { FlowsFile } from '../flows/flows-file.js';
import { FlowsReader } from '../flows/flows-reader.js';
import { FreePort } from '../http/free-port.js';
import { FormerState } from '../server/former-state.js';
import { ServerFile } from '../server/server-file.js';
import { StateFolder } from '../server/state-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import { type Machine, TFlowServer } from '../server/t-flow-server.js';
import { SettingsFile } from '../settings/settings-file.js';
import { StartConsent } from '../settings/start-consent.js';
import { Repository } from '../workspace/repository.js';
import { Browser } from './browser.js';
import { type CommandSetting, type Outcome, openAt } from './command.js';

/** The port T-Flow serves on unless told another, or unless something else has it. */
const USUAL_PORT = 4317;

export interface StartOptions {
  /** The port to listen on. 0: any free one. `null`: the usual one, or any free one if it is taken. */
  port: number | null;
  /** Whether to open the app in the browser. */
  open: boolean;
  /** Whether agents may run with no permission checks, when the settings ask for it. */
  allowsBypass: boolean;
}

/**
 * `t-flow start`: starts the one server of the repository it is run in, or points at the one
 * that runs already. The server stays up until it is told to stop.
 */
export class StartCommand {
  constructor(
    private readonly setting: CommandSetting,
    private readonly machine: Machine,
  ) {}

  async run(options: StartOptions): Promise<Outcome> {
    const { directory, environment, terminal, commands } = this.setting;
    const repository = await Repository.open(commands, directory);
    const serverFile = new ServerFile(repository);
    const running = await serverFile.running();
    if (running) {
      terminal.say(`T-Flow is already running at ${running.url}`);
      if (running.openAt) terminal.say(openAt(running.openAt));
      return 0;
    }

    // Whatever is refused here is refused before anything is written, and the repository stays as it was.
    const folder = new TFlowFolder(repository.root);
    const state = new StateFolder(repository.gitFolder);
    await folder.refuseLinks();
    const notRead = await new FormerState(repository, folder, state).check();
    const settings = await new SettingsFile(folder, repository.root).read();
    const consent = new StartConsent(folder.named('settings.yaml'), {
      allowsBypass: options.allowsBypass,
      environment,
    });
    consent.check(settings);

    if (notRead) terminal.say(notRead);
    await folder.prepare();
    const flowsName = folder.named('flows.yaml');
    const flows = new FlowsFile(folder.flowsFile, flowsName, new FlowsReader(flowsName));
    if (await flows.writeDefaultIfMissing()) {
      terminal.say(`Wrote ${flowsName}: the flows of this repository, for you to edit.`);
    }
    flows.load();
    await state.prepare();
    const key = await new KeyFile(state.keyFile).readOrMake();

    const port = options.port ?? (await new FreePort().orAny(USUAL_PORT));
    const server = await TFlowServer.start(
      { repository, folder, state, key, settings, flows },
      this.machine,
      port,
    );
    await serverFile.write({ pid: process.pid, url: server.url, turnKey: key.forTurns.text });
    this.stopOnSignal(server, serverFile);
    const warning = consent.warning(settings);
    if (warning) terminal.say(warning);
    if (server.asksForTrust) {
      terminal.say(
        'This repository is not trusted yet: the app asks you before any agent runs in it.',
      );
    }
    terminal.say(`T-Flow is listening at ${server.url}`);
    terminal.say(openAt(key.addressOn(server.url)));
    if (options.open) {
      await new Browser(commands, repository.root).open(server.addressForOneBrowser());
    }
    return 'serving';
  }

  /** A clean stop: the server ends its agents, and takes its note away, before the process ends. */
  private stopOnSignal(server: TFlowServer, serverFile: ServerFile): void {
    const stop = () => {
      server
        .stop()
        .then(() => serverFile.remove())
        .catch((error: unknown) => this.machine.log.error('T-Flow did not stop cleanly.', error))
        .finally(() => process.exit(0));
    };
    process.once('SIGTERM', stop);
    process.once('SIGINT', stop);
  }
}
