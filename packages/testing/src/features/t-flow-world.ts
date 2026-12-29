import { AfterAll, QuickPickleWorld } from 'quickpickle';
import { PuppetAgents } from '../agent/puppet-agent.js';
import { ApiClient } from '../api/api-client.js';
import type { Work } from '../api/types.js';
import { WorkDriver } from '../flow/work-driver.js';
import { type ProjectOptions, TempProject } from '../project/temp-project.js';
import { TFlowServer } from '../server/t-flow-server.js';
import { TFlowApp } from '../ui/t-flow-app.js';
import { Closing } from './closing.js';
import { LastRequest } from './last-request.js';
import { SharedBrowser, type WindowSize } from './shared-browser.js';
import { WorkSpokenOf } from './work-spoken-of.js';

/** The repository and the settings that T-Flow is started with, unless a scenario says otherwise. */
const AS_USUAL: ProjectOptions = {
  flows: 'owner.yaml',
  defaultFlowTakes: 'description',
  agentLimit: 4,
  agentModel: null,
  heavy: null,
  runtime: 'puppet',
  puppetsLetIn: true,
  permissions: 'accept-edits',
  fromBefore: false,
  usualWorktrees: false,
};

const USUAL_WINDOW: WindowSize = { width: 1440, height: 900 };

const browser = new SharedBrowser();
AfterAll(() => browser.close());

/** T-Flow, started in a repository of its own that the human trusts. */
export interface StartedTFlow {
  project: TempProject;
  server: TFlowServer;
  api: ApiClient;
  /** The agents, with the scenario holding their strings. */
  agents: PuppetAgents;
  /** Adds work, and walks it to where a scenario begins. */
  works: WorkDriver;
}

/**
 * What the steps of a scenario work on, new for each. It starts T-Flow, and opens the app, when a step
 * first needs them, so a step before that can still say what they start with. A scenario that needs
 * neither starts neither. Whatever it started is closed however the scenario ends.
 */
export class TFlowWorld extends QuickPickleWorld {
  readonly work = new WorkSpokenOf();
  readonly request = new LastRequest();
  readonly closing = new Closing();
  private readonly kept = new Map<unknown, unknown>();
  private options = AS_USUAL;
  private window = USUAL_WINDOW;
  private started: Promise<StartedTFlow> | null = null;
  private opened: Promise<TFlowApp> | null = null;

  /** Runs before the first step. */
  override async init(): Promise<void> {
    await super.init();
    if (this.info.steps.length === 0)
      throw new Error('This scenario has no steps, so it proves nothing.');
    this.context.onTestFinished(() => this.closing.close());
    await this.closing.add(() => this.request.endsAsExpected());
  }

  /** Has T-Flow start with something else than usual. */
  startsWith(options: Partial<ProjectOptions>): void {
    if (this.started) throw new Error('T-Flow runs already. Say this before a step that needs it.');
    this.options = { ...this.options, ...options };
  }

  /** Has the app open in a window of another size than usual. */
  opensIn(window: WindowSize): void {
    if (this.opened)
      throw new Error('The app is open already. Say this before a step that needs it.');
    this.window = window;
  }

  tFlow(): Promise<StartedTFlow> {
    this.started ??= this.start();
    return this.started;
  }

  /** The app, in a browser that has the key. */
  app(): Promise<TFlowApp> {
    this.opened ??= this.open();
    return this.opened;
  }

  /** "The work" as it stands now. */
  async workNow(): Promise<Work> {
    const { api } = await this.tFlow();
    return api.work(this.work.id);
  }

  /** What the steps of one subject keep for this scenario: made when the first of them asks for it. */
  its<Kept extends object>(kind: new (world: TFlowWorld) => Kept): Kept {
    const known = this.kept.get(kind);
    if (known instanceof kind) return known;
    const made = new kind(this);
    this.kept.set(kind, made);
    return made;
  }

  private async start(): Promise<StartedTFlow> {
    const project = await TempProject.create(this.options);
    await this.closing.add(() => project.remove());
    const server = new TFlowServer(project);
    await this.closing.add(() => server.shutDown());
    await server.start();
    const api = new ApiClient(server);
    const agents = new PuppetAgents(api);
    return { project, server, api, agents, works: new WorkDriver(api.in(project.id), agents) };
  }

  private async open(): Promise<TFlowApp> {
    const { server } = await this.tFlow();
    const context = await browser.open(this.window);
    await this.closing.add(() => context.close());
    const page = await context.newPage();
    const forbidden: string[] = [];
    page.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) forbidden.push(message.text());
    });
    await this.closing.add(() => {
      if (forbidden.length === 0) return;
      throw new Error(`The page needs what its own policy forbids:\n${forbidden.join('\n')}`);
    });
    const app = new TFlowApp(page, server);
    await app.takeKey();
    return app;
  }
}
