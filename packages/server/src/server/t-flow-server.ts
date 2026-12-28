import { KeyGuard } from '../access/key-guard.js';
import { Passes } from '../access/passes.js';
import type { ServerKey } from '../access/server-key.js';
import { AgentPool } from '../agents/agent-pool.js';
import { AgentReports, type ReportParts } from '../agents/agent-reports.js';
import type { AgentRuntime } from '../agents/agent-runtime.js';
import { PuppetRoutes } from '../agents/puppet/puppet.routes.js';
import { PuppetRuntime } from '../agents/puppet/puppet-runtime.js';
import { AttachmentRepository } from '../attachments/attachment.repository.js';
import { AttachmentRoutes } from '../attachments/attachment.routes.js';
import { AttachmentDesk } from '../attachments/attachment-desk.js';
import { Attachments } from '../attachments/attachments.js';
import { FileStore } from '../attachments/file-store.js';
import { UploadRepository } from '../attachments/upload.repository.js';
import { Uploads } from '../attachments/uploads.js';
import { AgentControls } from '../board/agent-controls.js';
import { Board } from '../board/board.js';
import { Gate } from '../board/gate.js';
import { WorkHistory } from '../board/history.js';
import { Restoration } from '../board/restoration.js';
import { WorkRepository } from '../board/work.repository.js';
import { WorkRoutes } from '../board/work.routes.js';
import { WorkViews } from '../board/work-views.js';
import { Announcer } from '../events/announcer.js';
import { EventStream } from '../events/event-stream.js';
import { EventRoutes } from '../events/events.routes.js';
import { FlowDrafts } from '../flows/flow-drafts.js';
import { FlowsRoutes } from '../flows/flows.routes.js';
import type { FlowsFile } from '../flows/flows-file.js';
import { GitHubCli } from '../github/github-cli.js';
import { IssueRoutes } from '../github/issue.routes.js';
import { Issues } from '../github/issues.js';
import { PullRequests } from '../github/pull-requests.js';
import { HandoffRepository } from '../handoffs/handoff.repository.js';
import { Handoffs } from '../handoffs/handoffs.js';
import { HeavyRoutes } from '../heavy/heavy.routes.js';
import { HeavyPrograms } from '../heavy/heavy-programs.js';
import { HeavyTurns } from '../heavy/heavy-turns.js';
import { ErrorReplies } from '../http/error-replies.js';
import { HttpServer, type ServedRoutes } from '../http/http-server.js';
import { Input } from '../http/input.js';
import { OwnAddress } from '../http/own-address.js';
import { WebApp } from '../http/web-app.js';
import { HoldWatch } from '../limits/hold-watch.js';
import { PlanHoldRepository } from '../limits/plan-hold.repository.js';
import { ModelCatalog } from '../models/model-catalog.js';
import { ModelChoice } from '../models/model-choice.js';
import { ModelsRoutes } from '../models/models.routes.js';
import { FollowThrough } from '../moves/follow-through.js';
import { Moves } from '../moves/moves.js';
import { PlanGauge } from '../project/plan-gauge.js';
import { ProjectRoutes } from '../project/project.routes.js';
import { ProjectSummary } from '../project/project-summary.js';
import { StartupChecks } from '../project/startup-checks.js';
import { Takeover } from '../project/takeover.js';
import { UsageRepository } from '../project/usage.repository.js';
import { Conversation } from '../session/conversation.js';
import { EntryRepository } from '../session/entry.repository.js';
import { Mailbox } from '../session/mailbox.js';
import { MessageRepository } from '../session/message.repository.js';
import { SessionRoutes } from '../session/session.routes.js';
import { Sessions } from '../session/sessions.js';
import type { Settings } from '../settings/settings.js';
import { Database } from '../store/database.js';
import { MIGRATIONS } from '../store/migrations/index.js';
import type { Clock } from '../system/clock.js';
import type { Commands } from '../system/commands.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Log } from '../system/log.js';
import { Inventory } from '../trust/inventory.js';
import { RepositoryFiles } from '../trust/repository-files.js';
import { Trust } from '../trust/trust.js';
import { TrustRepository } from '../trust/trust.repository.js';
import { TrustRoutes } from '../trust/trust.routes.js';
import { TrustQuestion } from '../trust/trust-question.js';
import { TrustedRuntime } from '../trust/trusted-runtime.js';
import { Instructions } from '../work/instructions.js';
import { NewWork } from '../work/new-work.js';
import { BaseBranch } from '../workspace/base-branch.js';
import type { Repository } from '../workspace/repository.js';
import { WorktreeFiles } from '../workspace/worktree-files.js';
import { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { StateFolder } from './state-folder.js';
import type { TFlowFolder } from './t-flow-folder.js';

/** What the machine gives the server: programs to run, the time, ids, and somewhere to log. */
export interface Machine {
  commands: Commands;
  clock: Clock;
  ids: IdGenerator;
  log: Log;
}

/** The repository a server serves, with its settings and its flows read and found valid. */
export interface Served {
  repository: Repository;
  folder: TFlowFolder;
  state: StateFolder;
  /** What a caller shows to be let in. */
  key: ServerKey;
  settings: Settings;
  flows: FlowsFile;
}

/**
 * The T-Flow server of one repository, and the one place its parts are put together. Starting
 * it takes over what an earlier server left, and only then listens. In a repository the human does
 * not trust yet, that waits until they do.
 */
export class TFlowServer {
  private constructor(
    /** `http://localhost:<port>`: the app and its API. */
    readonly url: string,
    private readonly trust: Trust,
    private readonly passes: Passes,
    private readonly http: HttpServer,
    private readonly agents: AgentPool,
    private readonly flows: FlowsFile,
    private readonly plan: PlanGauge,
    private readonly heavy: HeavyTurns,
    private readonly holdWatch: HoldWatch,
    private readonly database: Database,
  ) {}

  static async start(served: Served, machine: Machine, port: number): Promise<TFlowServer> {
    const { repository, folder, state, key, settings, flows } = served;
    const { commands, clock, ids, log } = machine;
    const limit = settings.agents.limit;

    const database = new Database(state.database);
    database.migrate(MIGRATIONS);
    const works = new WorkRepository(database);
    const entries = new EntryRepository(database);
    const messages = new MessageRepository(database);
    const usage = new UsageRepository(database);
    const holds = new PlanHoldRepository(database);
    const holdWatch = new HoldWatch(clock);
    const trust = new Trust(new TrustRepository(database), repository, clock);

    const files = new FileStore(state.files);
    const attachments = new Attachments(files, new AttachmentRepository(database), ids);
    const uploads = new Uploads(new UploadRepository(database), attachments);
    const handoffs = new Handoffs(new HandoffRepository(database), attachments, ids, clock);
    const mailbox = new Mailbox(messages, attachments);

    const worktrees = new WorktreeKeeper(repository, settings.worktrees.directory);
    const github = new GitHubCli(commands, repository.root, repository.name);
    const issues = new Issues(github, worktrees);
    const baseBranch = new BaseBranch(repository);

    const puppets = settings.agents.runtime === 'puppet' ? new PuppetRuntime(ids) : null;
    const runtime = new TrustedRuntime(
      puppets ?? (await TFlowServer.claude(served, machine)),
      trust,
    );
    const checks = new StartupChecks(runtime, github, worktrees, limit);
    const takeover = new Takeover();
    const plan = new PlanGauge();
    const heavy = new HeavyTurns(settings.agents.heavy);
    const heavyPrograms = new HeavyPrograms(settings.agents.heavy, {
      folder: state.heavy,
      serverFile: state.serverFile,
    });
    const inventory = new Inventory(
      new RepositoryFiles(repository),
      repository.root,
      settings.worktrees.directory,
    );
    // The board begins once it is trusted, and what begins it is put together further down.
    const question = new TrustQuestion(trust, inventory, () => begin());
    const project = new ProjectSummary({
      repository,
      baseBranch,
      flowsFile: folder.named('flows.yaml'),
      limit,
      permissions: settings.agents.permissions,
      question,
      works,
      usage,
      plan,
      heavy,
      checks,
      takeover,
      clock,
    });

    const modelChoice = new ModelChoice(settings.agents.model);
    const views = new WorkViews(works, handoffs, attachments, modelChoice, heavy, holds, limit);
    const stream = new EventStream(ids);
    const announcer = new Announcer(stream, works, views, mailbox, project);
    // Agents are told what moves decide, and their reports are moves: each needs the other.
    const agents = new AgentPool(
      runtime,
      works,
      modelChoice,
      heavyPrograms,
      (work) => new AgentReports(work, reportParts),
      log,
    );
    const moves = new Moves(
      database,
      { works, entries, mailbox, instructions: new Instructions(), clock, ids },
      limit,
      announcer,
      new FollowThrough(agents, worktrees, files, log),
      holds,
      holdWatch,
    );
    const reportParts: ReportParts = {
      moves,
      works,
      handoffs,
      attachments,
      worktreeFiles: new WorktreeFiles(),
      pullRequests: new PullRequests(github),
      usage,
      clock,
    };

    const board = new Board({
      moves,
      works,
      flows,
      issues,
      worktrees,
      uploads,
      attachments,
      newWork: new NewWork(ids, clock),
    });
    const input = new Input();
    const routes: ServedRoutes = {
      behindTheKey: [
        new ProjectRoutes(project, baseBranch, question),
        new FlowsRoutes(flows, new FlowDrafts(runtime, flows, settings.agents.model), input),
        new ModelsRoutes(new ModelCatalog(runtime, settings.agents.model)),
        new IssueRoutes(issues, input),
        new WorkRoutes(
          {
            board,
            gate: new Gate(moves, handoffs),
            controls: new AgentControls(moves),
            handoffs,
            history: new WorkHistory(entries),
            views,
          },
          input,
        ),
        new SessionRoutes(
          new Sessions(entries, mailbox),
          new Conversation(moves, mailbox, messages, uploads, ids),
          board,
          views,
          input,
        ),
        new AttachmentRoutes(new AttachmentDesk(moves, works, attachments, uploads), files, input),
        new EventRoutes(stream, input),
        ...(puppets ? [new PuppetRoutes(puppets, board, input)] : []),
      ],
      beforeTheTrust: [new TrustRoutes(question, project, announcer)],
      withTheirOwn: [new HeavyRoutes(heavy, input, key.forTurns)],
    };
    const passes = new Passes(clock);
    const errors = new ErrorReplies(log);
    const http = new HttpServer(
      routes,
      errors,
      new WebApp(errors),
      new OwnAddress(),
      new KeyGuard(key, passes),
      trust,
    );

    const begin = async () => {
      await new Restoration(moves, works, takeover).restore();
      holdWatch.follow(holds.find(), () => {
        moves
          .make((move) => move.endHold())
          .catch((error) =>
            log.error('The agents that waited for a limit could not go on.', error),
          );
      });
    };

    await Promise.all([checks.make(), baseBranch.read(), heavyPrograms.write(), question.read()]);
    if (trust.isGiven) await begin();
    flows.follow((reading) => announcer.flowsChanged(reading));
    plan.follow(runtime, () => announcer.projectIfChanged());
    heavy.follow((works) => announcer.heavyMoved(works));
    const url = await http.listen(port);
    return new TFlowServer(
      url,
      trust,
      passes,
      http,
      agents,
      flows,
      plan,
      heavy,
      holdWatch,
      database,
    );
  }

  /** True until the human has said that they trust the repository: the app asks them. */
  get asksForTrust(): boolean {
    return !this.trust.isGiven;
  }

  /** An address that opens the app with the key, for one browser and for a short while. */
  addressForOneBrowser(): string {
    return `${this.url}/?pass=${this.passes.issue()}`;
  }

  /** Stops serving, and ends every agent with the server. What they were doing is saved already. */
  async stop(): Promise<void> {
    this.flows.close();
    this.plan.stop();
    this.heavy.close();
    this.holdWatch.stop();
    await this.http.close();
    await this.agents.stopAll();
    this.database.close();
  }

  /** Claude's runtime is loaded only where it runs: tests with puppets never pay for it. */
  private static async claude(served: Served, machine: Machine): Promise<AgentRuntime> {
    const { ClaudeRuntime } = await import('../agents/claude/claude-runtime.js');
    const { PluginRoot } = await import('../agents/claude/plugin-root.js');
    const setup = {
      permissions: served.settings.agents.permissions,
      plugin: new PluginRoot(import.meta.dirname).find(),
      readable: [served.state.files],
      heavy: served.settings.agents.heavy,
    };
    return new ClaudeRuntime(setup, machine, served.repository.root);
  }
}
