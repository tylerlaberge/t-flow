import { KeyFile } from '../access/key-file.js';
import { CannotStart } from '../errors/cannot-start.js';
import { FlowsFile } from '../flows/flows-file.js';
import { FlowsReader } from '../flows/flows-reader.js';
import { FreePort } from '../http/free-port.js';
import { couldNotOpen, refuseWhatIsWrong } from '../repositories/openings.js';
import { isRegistered } from '../repositories/register.repository.js';
import { HomeFolder } from '../server/home-folder.js';
import { HomeLock } from '../server/home-lock.js';
import { type RunningServer, ServerFinder } from '../server/running-server.js';
import { ServerFile } from '../server/server-file.js';
import { StateFolder } from '../server/state-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import { type Machine, type StartedIn, TFlowServer } from '../server/t-flow-server.js';
import type { Settings } from '../settings/settings.js';
import { SettingsFile } from '../settings/settings-file.js';
import { StartConsent } from '../settings/start-consent.js';
import { STILL_THERE } from '../upgrade/cannot-take-board.js';
import { FilesFromBefore } from '../upgrade/files-from-before.js';
import { TrustFromBefore } from '../upgrade/trust-from-before.js';
import { Repository } from '../workspace/repository.js';
import { Browser } from './browser.js';
import { type CommandSetting, NOT_TRUSTED_YET, type Outcome, openAt } from './command.js';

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

/** What a server is started with, found to be in order before anything was written. */
interface InOrder {
  settings: Settings;
  /** What to tell of the settings that were allowed. */
  warning: string | null;
  startedIn: StartedIn | null;
}

/**
 * `t-flow start`: starts the one server of the developer, or has the one that runs open the
 * repository this is typed in. The server stays up until it is told to stop.
 */
export class StartCommand {
  private readonly home: HomeFolder;

  constructor(
    private readonly setting: CommandSetting,
    private readonly machine: Machine,
  ) {
    this.home = HomeFolder.of(setting.environment, setting.userHome);
  }

  async run(options: StartOptions): Promise<Outcome> {
    const { directory, commands } = this.setting;
    const repository = await Repository.find(commands, directory);
    const finder = new ServerFinder(this.home);
    for (;;) {
      const running = await finder.findAnswering();
      if (running) return this.join(running, repository, options);
      const inOrder = await this.checkAll(repository, options);
      await this.prepareHome(repository);
      const lock = HomeLock.take(this.home.lockFile);
      // Another start was a moment quicker: it is waited for, and joined.
      if (lock === null) continue;
      try {
        return await this.serve(lock, inOrder, options);
      } catch (error) {
        lock.release();
        throw error;
      }
    }
  }

  /** Makes the home folder ready. When that fails, a board that waits to be moved there is still safe. */
  private async prepareHome(repository: Repository | null): Promise<void> {
    try {
      await this.home.prepare();
    } catch (error) {
      const old = repository && new StateFolder(repository.gitFolder);
      if (!(error instanceof CannotStart) || !(await old?.hasBoard())) throw error;
      throw new CannotStart(`${error.message}\n\n${STILL_THERE}.`);
    }
  }

  /** Has the server that runs open this repository, and points at it. */
  private async join(
    server: RunningServer,
    repository: Repository | null,
    options: StartOptions,
  ): Promise<Outcome> {
    const { terminal } = this.setting;
    const opened = await server.open({ directory: repository?.root ?? null });
    for (const line of opened.told) terminal.say(line);
    if (opened.repository?.standing === 'not-trusted') terminal.say(NOT_TRUSTED_YET);
    const id = opened.repository?.id ?? null;
    terminal.say(`T-Flow is already running at ${server.url}`);
    terminal.say(openAt(server.addressWithKey(id)));
    if (options.open) await this.openInBrowser(await server.addressWithPass(id));
    return 0;
  }

  /** Whatever is refused here is refused before anything is written, and all stays as it was. */
  private async checkAll(
    repository: Repository | null,
    { allowsBypass }: StartOptions,
  ): Promise<InOrder> {
    const { home } = this;
    const files =
      repository === null ? null : await this.filesFromBefore(repository).catch(couldNotOpen);
    // Settings that come along hold from this start on, so they need the same consent as any.
    const brought = files?.settingsText ?? null;
    const place = repository !== null && brought !== null ? new TFlowFolder(repository.root) : home;
    const file = new SettingsFile(place);
    const settings = brought === null ? await file.read() : file.saying(brought);
    const { environment } = this.setting;
    const consent = new StartConsent(place.named('settings.yaml'), { allowsBypass, environment });
    consent.check(settings);
    return {
      settings,
      warning: consent.warning(settings),
      startedIn: repository && files && { directory: repository.root, files },
    };
  }

  private async filesFromBefore(repository: Repository): Promise<FilesFromBefore> {
    const { home } = this;
    const { commands } = this.setting;
    const isOnBoard = isRegistered(home.database, repository.gitFolder);
    await refuseWhatIsWrong(repository, home, commands, isOnBoard);
    const before = new TrustFromBefore(new StateFolder(repository.gitFolder), commands);
    const wereTrusted = !isOnBoard && (await before.covers(repository.gitFolder));
    return FilesFromBefore.find(new TFlowFolder(repository.root), home, wereTrusted, true);
  }

  private async serve(
    lock: HomeLock,
    { settings, warning, startedIn }: InOrder,
    { port, open }: StartOptions,
  ): Promise<Outcome> {
    const { home, machine } = this;
    const { terminal } = this.setting;
    const serverFile = new ServerFile(home.serverFile);
    await home.closeAll();
    // A server that was killed left its note, and whoever reads that now would take it for this one's.
    await serverFile.remove();
    // The folder T-Flow was started in may be deleted while it runs, and no program starts in one that is.
    process.chdir(home.path);
    await startedIn?.files.copy();
    const flowsName = home.named('flows.yaml');
    const flows = new FlowsFile(home.flowsFile, flowsName, new FlowsReader(flowsName));
    flows.load();
    const key = await new KeyFile(home.keyFile).readOrMake();

    const server = await TFlowServer.start(
      { home, key, settings, flows },
      machine,
      port ?? (await new FreePort().orAny(USUAL_PORT)),
      startedIn,
    );
    await serverFile.write({ pid: process.pid, url: server.url, turnKey: key.forTurns.text });
    this.stopOnSignal(server, serverFile, lock);
    const { opened } = server;
    for (const line of opened?.told ?? []) terminal.say(line);
    if (warning) terminal.say(warning);
    if (opened?.repository.standing === 'not-trusted') terminal.say(NOT_TRUSTED_YET);
    if (flows.current().flows.length === 0) {
      terminal.say('No flows yet: add one on the Flows page of the app.');
    }
    terminal.say(`T-Flow is listening at ${server.url}`);
    terminal.say(openAt(key.addressOn(server.url, opened?.repository.id ?? null)));
    if (open) await this.openInBrowser(server.addressForOneBrowser());
    return 'serving';
  }

  private openInBrowser(address: string): Promise<void> {
    return new Browser(this.setting.commands, this.home.path).open(address);
  }

  /** A clean stop: the server ends its agents, and takes its note away, before the process ends. */
  private stopOnSignal(server: TFlowServer, serverFile: ServerFile, lock: HomeLock): void {
    const stop = () => {
      server
        .stop()
        .then(() => serverFile.remove())
        .catch((error: unknown) => this.machine.log.error('T-Flow did not stop cleanly.', error))
        .finally(() => {
          lock.release();
          process.exit(0);
        });
    };
    process.once('SIGTERM', stop);
    process.once('SIGINT', stop);
  }
}
