import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';
import { PuppetAgents } from './agent/puppet-agent.js';
import { PuppetFlowWriter } from './agent/puppet-flow-writer.js';
import { ApiClient } from './api/api-client.js';
import { WorkDriver } from './flow/work-driver.js';
import type { SlowChecks } from './project/slow-checks.js';
import {
  type AgentPermissions,
  type AgentRuntime,
  type FlowInput,
  type GitHubState,
  type HeavySetting,
  TempProject,
} from './project/temp-project.js';
import { installEarlierVersionIn } from './server/earlier-version.js';
import { FormerServer } from './server/former-server.js';
import { OtherServers, type RunningServer } from './server/other-servers.js';
import { TFlowCli, TFlowServer } from './server/t-flow-server.js';
import { TFlowApp } from './ui/t-flow-app.js';

/** What a test may set with `test.use({ ... })` before its project is made. */
export interface Options {
  /** The file of `fixtures/flows` the project starts with. `null`: it has no flows file. */
  flows: string | null;
  /**
   * What the default flow of that file takes. The fixtures' flows name no input, so they take
   * a description; `issue` makes the default flow take a GitHub issue in its place.
   */
  defaultFlowTakes: FlowInput;
  /** How many agents may run at once. */
  agentLimit: number;
  /** The model the settings name for every agent. `null`: they name none. */
  agentModel: string | null;
  /** The commands of which only so many may run at once. `null`: the settings name none. */
  heavy: HeavySetting | null;
  /** Whether the server finds the GitHub CLI, and finds it signed in. */
  github: GitHubState;
  /** Puppet agents, which a test drives, everywhere but in the live tests. */
  agentRuntime: AgentRuntime;
  /** Whether the server's environment lets puppets in: `T_FLOW_PUPPET=1`. */
  puppetsLetIn: boolean;
  /** What a real agent may do without asking, as the settings file says it. */
  agentPermissions: AgentPermissions;
  /** Whether the server is started with `--allow-bypass`. */
  allowBypass: boolean;
  /** Whether the server opens the browser when it starts. The browser only notes what it was given. */
  opensBrowser: boolean;
  /** Whether the repository is trusted once the server has started. False: the app still asks. */
  trusted: boolean;
  /**
   * Whether only an earlier version of T-Flow ever ran in the repository: its flows and its settings
   * are in the checkout, and the developer has no home folder for T-Flow yet.
   */
  fromBefore: boolean;
  /** Whether worktrees go where T-Flow puts them by itself: in `.t-flow/worktrees`. */
  usualWorktrees: boolean;
}

/** Another repository of the developer's, `ledger`, opened on the same board and trusted. */
export interface Joined {
  project: TempProject;
  cli: TFlowCli;
  /** The server's API, asked about that repository. */
  api: ApiClient;
  /** Adds work to that repository. */
  works: WorkDriver;
}

export interface Testers {
  /** A git repository made for this test. */
  project: TempProject;
  /** The `t-flow` command, run in the project. */
  cli: TFlowCli;
  /** A T-Flow server for the project, not started: for a test of the start itself. */
  idleServer: TFlowServer;
  /** That server, started. A test that never asks for it starts none. */
  server: TFlowServer;
  /** Starts T-Flow from other places, and stops it when the test ends. */
  others: OtherServers;
  /** A second repository on the board of `server`. */
  ledger: Joined;
  /** Stands in for a server that an earlier version of T-Flow left running in the project. */
  formerServer: FormerServer;
  /** The earlier version itself, started in the project as a developer did who has never had another. */
  earlier: RunningServer;
  /** The server's HTTP API. */
  api: ApiClient;
  /** The agents, with the test holding their strings. */
  agents: PuppetAgents;
  /** Claude as the writer of flows, with the test saying what it writes. */
  flowWriter: PuppetFlowWriter;
  /** Adds work to the repository T-Flow was started in, and walks it to where a test begins. */
  works: WorkDriver;
  /** The slow checks that agents run, with the test holding each open. */
  checks: SlowChecks;
  /** The files of `fixtures/files`, to attach. */
  samples: SampleFiles;
  /** The app, open in a browser on the server. */
  app: TFlowApp;
}

/** The sample files a test attaches: a screenshot, a recording, a log, a query. */
export class SampleFiles {
  readonly screenshot = this.path('degraded-badge-sketch.png');
  readonly recording = this.path('dlq-replay-selected.webm');
  readonly log = this.path('vitest-dlq.log');
  readonly query = this.path('failure-streak-query.sql');

  path(name: string): string {
    return fileURLToPath(new URL(`../fixtures/files/${name}`, import.meta.url));
  }

  bytes(path: string): Promise<Buffer> {
    return readFile(path);
  }
}

export const test = base.extend<Testers & Options>({
  flows: ['owner.yaml', { option: true }],
  defaultFlowTakes: ['description', { option: true }],
  agentLimit: [4, { option: true }],
  agentModel: [null, { option: true }],
  heavy: [null, { option: true }],
  github: ['signed-in', { option: true }],
  agentRuntime: ['puppet', { option: true }],
  puppetsLetIn: [true, { option: true }],
  agentPermissions: ['accept-edits', { option: true }],
  allowBypass: [false, { option: true }],
  opensBrowser: [false, { option: true }],
  trusted: [true, { option: true }],
  fromBefore: [false, { option: true }],
  usualWorktrees: [false, { option: true }],

  project: async (
    {
      flows,
      defaultFlowTakes,
      agentLimit,
      agentModel,
      heavy,
      github,
      agentRuntime,
      puppetsLetIn,
      agentPermissions,
      fromBefore,
      usualWorktrees,
    },
    use,
  ) => {
    const project = await TempProject.create({
      flows,
      defaultFlowTakes,
      agentLimit,
      agentModel,
      heavy,
      github,
      runtime: agentRuntime,
      puppetsLetIn,
      permissions: agentPermissions,
      fromBefore,
      usualWorktrees,
    });
    await use(project);
    await project.remove();
  },

  cli: async ({ project }, use) => {
    await use(new TFlowCli(project));
  },

  idleServer: async ({ project, allowBypass, opensBrowser, trusted }, use) => {
    const server = new TFlowServer(project, { allowBypass, opensBrowser, trusts: trusted });
    await use(server);
    await server.shutDown();
  },

  server: async ({ idleServer }, use) => {
    await idleServer.start();
    await use(idleServer);
  },

  others: async ({ project: _ }, use) => {
    const others = new OtherServers();
    await use(others);
    await others.shutDown();
  },

  ledger: async ({ project, server: _, api, agents }, use) => {
    const other = await project.another('ledger');
    const cli = new TFlowCli(other);
    await cli.start('--no-open');
    const itsApi = api.in(other.id);
    await itsApi.trust();
    await use({ project: other, cli, api: itsApi, works: new WorkDriver(itsApi, agents) });
  },

  formerServer: async ({ project }, use) => {
    const former = await FormerServer.startIn(project);
    await use(former);
    former.shutDown();
  },

  earlier: async ({ project, others }, use) => {
    project.tFlowHomeIs(null);
    const program = await installEarlierVersionIn(project.folderFor('earlier-version'));
    await use(await others.startIn(project, { program, trusts: true }));
  },

  api: async ({ server }, use) => {
    await use(new ApiClient(server));
  },

  agents: async ({ api }, use) => {
    await use(new PuppetAgents(api));
  },

  flowWriter: async ({ api }, use) => {
    await use(new PuppetFlowWriter(api));
  },

  works: async ({ project, api, agents }, use) => {
    await use(new WorkDriver(project.id === null ? api : api.in(project.id), agents));
  },

  checks: async ({ project }, use) => {
    const checks = project.slowChecks;
    await use(checks);
    checks.endAll();
  },

  samples: async ({}, use) => {
    await use(new SampleFiles());
  },

  app: async ({ page, server }, use) => {
    const stopped: string[] = [];
    page.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) stopped.push(message.text());
    });
    const app = new TFlowApp(page, server);
    await app.takeKey();
    await use(app);
    expect(stopped, 'the page needs what its own policy forbids').toEqual([]);
  },
});

export { expect };
