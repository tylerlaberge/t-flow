import type { Page } from '@playwright/test';
import { AfterAll, QuickPickleWorld } from 'quickpickle';
import { PuppetAgents } from '../agent/puppet-agent.js';
import { PuppetFlowWriter } from '../agent/puppet-flow-writer.js';
import { ApiClient } from '../api/api-client.js';
import type { Work } from '../api/types.js';
import { WorkDriver } from '../flow/work-driver.js';
import { type ProjectOptions, TempProject } from '../project/temp-project.js';
import { type StartOptions, TFlowCli, TFlowServer } from '../server/t-flow-server.js';
import { TFlowApp } from '../ui/t-flow-app.js';
import { Closing } from './closing.js';
import { LastRequest } from './last-request.js';
import { SharedBrowser, type WindowSize } from './shared-browser.js';
import { WorkSpokenOf } from './work-spoken-of.js';

/** The repository, the settings, and the way T-Flow is started in them. */
export type StartsWith = ProjectOptions & Partial<StartOptions>;

/** What T-Flow is started with, unless a scenario says otherwise. */
const AS_USUAL: StartsWith = {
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

/** A repository of the developer's own, where T-Flow is not started yet. */
export interface Repository {
  project: TempProject;
  /** The `t-flow` command, typed in the repository. */
  cli: TFlowCli;
  /** The server that a start would be: for a scenario about the start itself. */
  server: TFlowServer;
}

/** T-Flow, started in that repository, which the human trusts. */
export interface StartedTFlow extends Repository {
  api: ApiClient;
  /** The agents, with the scenario holding their strings. */
  agents: PuppetAgents;
  /** Adds work, and walks it to where a scenario begins. */
  works: WorkDriver;
  /** Claude as the writer of flows, with the scenario saying what it writes. */
  flowWriter: PuppetFlowWriter;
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
  private made: Promise<Repository> | null = null;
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
  startsWith(options: Partial<StartsWith>): void {
    if (this.made)
      throw new Error('The repository is made already. Say this before a step that needs it.');
    this.options = { ...this.options, ...options };
  }

  /** Has the app open in a window of another size than usual. */
  opensIn(window: WindowSize): void {
    if (this.opened)
      throw new Error('The app is open already. Say this before a step that needs it.');
    this.window = window;
  }

  /** The repository alone, with nothing started in it. */
  repository(): Promise<Repository> {
    this.made ??= this.make();
    return this.made;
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

  /**
   * A page of its own, with nothing open and no key: for what is opened outside of the app. What its own
   * policy forbids there is no failure.
   */
  async barePage(): Promise<Page> {
    const context = await browser.open(this.window);
    await this.closing.add(() => context.close());
    return context.newPage();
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
    this.closing.goesOn();
    const made = new kind(this);
    this.kept.set(kind, made);
    return made;
  }

  private async make(): Promise<Repository> {
    this.closing.goesOn();
    const project = await TempProject.create(this.options);
    await this.closing.add(() => project.remove());
    const server = new TFlowServer(project, this.options);
    await this.closing.add(() => server.shutDown());
    await this.closing.add(() => project.slowChecks.endAll());
    return { project, server, cli: new TFlowCli(project) };
  }

  private async start(): Promise<StartedTFlow> {
    const repository = await this.repository();
    await repository.server.start();
    const api = new ApiClient(repository.server);
    const agents = new PuppetAgents(api);
    const works = new WorkDriver(api.in(repository.project.id), agents);
    return { ...repository, api, agents, works, flowWriter: new PuppetFlowWriter(api) };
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
