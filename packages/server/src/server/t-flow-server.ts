import { resolve } from 'node:path';
import { KeyGuard } from '../access/key-guard.js';
import { PassRoutes } from '../access/pass.routes.js';
import { Passes } from '../access/passes.js';
import type { ServerKey } from '../access/server-key.js';
import { AgentPool } from '../agents/agent-pool.js';
import { AgentReports, type ReportParts } from '../agents/agent-reports.js';
import type { AgentRuntime } from '../agents/agent-runtime.js';
import { Introductions } from '../agents/introductions.js';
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
import { Answers } from '../repositories/answers.js';
import { BoardPermit } from '../repositories/board-permit.js';
import { ChangeGuard } from '../repositories/change-guard.js';
import { Offers } from '../repositories/offers.js';
import { type Opened, Openings } from '../repositories/openings.js';
import { RegisterRepository, type RepositoryRecord } from '../repositories/register.repository.js';
import { Repositories } from '../repositories/repositories.js';
import { RepositoryRoutes } from '../repositories/repository.routes.js';
import { RepositoryOnBoard, type RepositoryTools } from '../repositories/repository-on-board.js';
import { Workplaces } from '../repositories/workplaces.js';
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
import { InTurn } from '../system/in-turn.js';
import type { Log } from '../system/log.js';
import { Inventory } from '../trust/inventory.js';
import { RepositoryFiles } from '../trust/repository-files.js';
import { TrustRepository } from '../trust/trust.repository.js';
import { TrustRoutes } from '../trust/trust.routes.js';
import { TrustedRuntime } from '../trust/trusted-runtime.js';
import { BoardMove } from '../upgrade/board-move.js';
import type { FilesFromBefore } from '../upgrade/files-from-before.js';
import { Instructions } from '../work/instructions.js';
import { NewWork } from '../work/new-work.js';
import { BaseBranch } from '../workspace/base-branch.js';
import { Repository } from '../workspace/repository.js';
import type { Claims } from '../workspace/workspace.js';
import { WorktreeFiles } from '../workspace/worktree-files.js';
import { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { HomeFolder } from './home-folder.js';
import { addressOf } from './running-server.js';

/** What the machine gives the server: programs to run, the time, ids, and somewhere to log. */
export interface Machine {
  commands: Commands;
  clock: Clock;
  ids: IdGenerator;
  log: Log;
}

/** What a server serves, with the settings and the flows read and found valid. */
export interface Served {
  /** The developer's folder, which this server alone has. */
  home: HomeFolder;
  /** What a caller shows to be let in. */
  key: ServerKey;
  settings: Settings;
  flows: FlowsFile;
}

/** The folder T-Flow is started in, if that is in a repository, and what was found there already. */
export interface StartedIn {
  directory: string;
  files: FilesFromBefore;
}

/**
 * The one T-Flow server of a developer, and the one place its parts are put together. It opens the
 * repository it is started in, takes over what an earlier server left, and only then listens. What
 * belongs to a repository the human does not trust yet, or that is not there, waits until it can be
 * taken up.
 */
export class TFlowServer {
  private constructor(
    /** `http://localhost:<port>`: the app and its API. */
    readonly url: string,
    /** What came of opening the repository it was started in. `null`: it was started in none. */
    readonly opened: Opened | null,
    private readonly passes: Passes,
    /** What is ended when the server stops, one after the other. */
    private readonly parts: {
      flows: FlowsFile;
      repositories: Repositories;
      plan: PlanGauge;
      heavy: HeavyTurns;
      holdWatch: HoldWatch;
      http: HttpServer;
      agents: AgentPool;
      database: Database;
    },
  ) {}

  static async start(
    { home, key, settings, flows }: Served,
    machine: Machine,
    port: number,
    startedIn: StartedIn | null,
  ): Promise<TFlowServer> {
    const { commands, clock, ids, log } = machine;
    const { limit, model, permissions } = settings.agents;

    const database = new Database(home.database);
    database.migrate(MIGRATIONS);
    const works = new WorkRepository(database);
    const entries = new EntryRepository(database);
    const messages = new MessageRepository(database);
    const usage = new UsageRepository(database);
    const holds = new PlanHoldRepository(database);
    const holdWatch = new HoldWatch(clock);

    const files = new FileStore(home.files, home.filesForAgents);
    const attachments = new Attachments(files, new AttachmentRepository(database), ids);
    const uploads = new Uploads(new UploadRepository(database), attachments);
    const handoffs = new Handoffs(new HandoffRepository(database), attachments, ids, clock);
    const mailbox = new Mailbox(messages, attachments);

    const github = new GitHubCli(commands, home.path);
    const worktreesOf = (repository: Repository, claims?: Claims) =>
      new WorktreeKeeper(
        repository,
        resolve(repository.root, settings.worktrees.directory),
        claims,
      );
    const toolsFor = (record: RepositoryRecord): RepositoryTools => {
      const repository = Repository.known(commands, record);
      const worktrees = worktreesOf(repository, {
        branches: () => works.branchesInUse(record.id),
        worktrees: () => works.worktreesInUse(),
      });
      return {
        repository,
        worktrees,
        issues: new Issues(github, repository, worktrees),
        baseBranch: new BaseBranch(repository),
        inventory: new Inventory(
          new RepositoryFiles(repository),
          repository.root,
          worktrees.directory,
        ),
      };
    };
    const register = new RegisterRepository(database);
    const boardMove = new BoardMove(home, database, files, register, commands, clock, ids, log);
    // Before anything is read of the board: a move may have been cut off.
    await boardMove.putRight();
    const trusts = new TrustRepository(database);
    const repositories = new Repositories(
      register,
      trusts,
      (record) => new RepositoryOnBoard(record, toolsFor(record), toolsFor, trusts),
      log,
    );
    const offers = new Offers(repositories, trusts, works);
    const inTurn = new InTurn();
    const answers = new Answers({
      repositories,
      offers,
      trusts,
      works,
      database,
      inTurn,
      clock,
    });
    const changes = new ChangeGuard(repositories, works);
    const openings = new Openings({
      home,
      commands,
      repositories,
      register,
      trusts,
      boardMove,
      flows,
      works,
      worktreesOf,
      offers,
      inTurn,
      clock,
    });

    const puppets = settings.agents.runtime === 'puppet' ? new PuppetRuntime(ids) : null;
    const filesFor = (work: string) => files.openFor(works.find(work)?.repository ?? work);
    const runtime = new TrustedRuntime(
      puppets ?? (await TFlowServer.claude(home, settings, machine, filesFor)),
      new BoardPermit(repositories, works),
    );
    const checks = new StartupChecks(runtime, github, limit);
    const takeover = new Takeover();
    const plan = new PlanGauge();
    const heavy = new HeavyTurns(settings.agents.heavy);
    const heavyPrograms = new HeavyPrograms(settings.agents.heavy, {
      folder: home.heavy,
      serverFile: home.serverFile,
    });
    const project = new ProjectSummary({
      repositories,
      offers,
      flowsFile: home.named('flows.yaml'),
      flowsPath: home.flowsFile,
      limit,
      permissions,
      works,
      usage,
      plan,
      heavy,
      checks,
      takeover,
      clock,
    });

    const views = new WorkViews(
      works,
      handoffs,
      attachments,
      new ModelChoice(model),
      heavy,
      holds,
      limit,
      repositories,
    );
    const stream = new EventStream(ids);
    const announcer = new Announcer(stream, works, views, mailbox, project, repositories);
    // Agents are told what moves decide, and their reports are moves: each needs the other.
    const instructions = new Instructions();
    const introductions = new Introductions(works, attachments, instructions);
    const workplaces = new Workplaces({
      repositories,
      works,
      tell: (work) => announcer.workMoved(work),
      log,
    });
    const agents = new AgentPool({
      runtime,
      works,
      modelChoice: new ModelChoice(model),
      heavy: heavyPrograms,
      workplaces,
      introductionOf: (work) => introductions.of(work),
      listenerOf: (work) => new AgentReports(work, reportParts),
      log,
    });
    const followThrough = new FollowThrough(agents, repositories, files, log);
    const moves = new Moves(
      database,
      { works, entries, mailbox, instructions, clock, ids },
      limit,
      announcer,
      followThrough,
      holds,
      holdWatch,
      repositories,
    );
    const reportParts: ReportParts = {
      moves,
      works,
      repositories,
      handoffs,
      attachments,
      worktreeFiles: new WorktreeFiles(),
      pullRequests: new PullRequests(github),
      usage,
      clock,
    };

    const newWork = new NewWork(ids, clock);
    const board = new Board({ moves, works, flows, uploads, attachments, newWork });
    const input = new Input();
    const passes = new Passes(clock);
    const routes: ServedRoutes = {
      behindTheKey: [
        new ProjectRoutes(project, repositories, input),
        new TrustRoutes(repositories, answers, project, input),
        new RepositoryRoutes(repositories, openings, flows, input),
        new PassRoutes(passes),
        new FlowsRoutes(flows, new FlowDrafts(runtime, flows, model), repositories, input),
        new ModelsRoutes(new ModelCatalog(runtime, model), repositories, input),
        new IssueRoutes(repositories, input),
        new WorkRoutes(
          {
            board,
            gate: new Gate(moves, handoffs),
            controls: new AgentControls(moves, workplaces),
            handoffs,
            history: new WorkHistory(entries),
            views,
          },
          repositories,
          input,
        ),
        new SessionRoutes(
          new Sessions(entries, mailbox),
          new Conversation(moves, mailbox, messages, uploads, ids, workplaces),
          board,
          views,
          input,
        ),
        new AttachmentRoutes(new AttachmentDesk(moves, works, attachments, uploads), files, input),
        new EventRoutes(stream, input),
        ...(puppets ? [new PuppetRoutes(puppets, board, input)] : []),
      ],
      withTheirOwn: [new HeavyRoutes(heavy, input, key.forTurns, changes)],
    };
    const errors = new ErrorReplies(log);
    const http = new HttpServer(
      routes,
      errors,
      new WebApp(errors),
      new OwnAddress(),
      new KeyGuard(key, passes),
      changes,
      input,
    );

    // First of all, since it may be refused, and since the board may get what it had kept before.
    const opened = startedIn && (await openings.open(startedIn.directory, startedIn.files));
    const read = Promise.all(
      repositories.all
        .filter((repository) => repository !== opened?.repository)
        .flatMap((repository) => [repository.checkGit(), repository.readAnew()]),
    );
    await Promise.all([checks.make(), heavyPrograms.write()]);
    const restoration = new Restoration(moves, works, takeover, workplaces, log);
    await repositories.begin({
      toTakeUp: (ready) => restoration.toTakeUp(ready),
      gone: async (repository) => {
        await followThrough.letGo(works.ofRepository(repository).map(({ id }) => id));
        // The places its agents held are free, and whoever queues for one elsewhere gets it now.
        await moves.make(() => undefined);
      },
      changed: (otherwise) => announcer.repositoriesChanged(otherwise),
    });
    await read;
    repositories
      .readNames()
      .catch((error) => log.error('What the repositories are called could not be read.', error));
    holdWatch.follow(holds.find(), () => {
      moves
        .make((move) => move.endHold())
        .catch((error) => log.error('The agents that waited for a limit could not go on.', error));
    });
    flows.follow((reading) => announcer.flowsChanged(reading));
    plan.follow(runtime, () => announcer.projectIfChanged());
    heavy.follow((moved) => announcer.heavyMoved(moved));
    const url = await http.listen(port);
    const parts = { flows, repositories, plan, heavy, holdWatch, http, agents, database };
    return new TFlowServer(url, opened, passes, parts);
  }

  /** An address that opens the app with the key, for one browser and for a short while. */
  addressForOneBrowser(): string {
    const { opened } = this;
    return addressOf(this.url, { pass: this.passes.issue(), in: opened?.repository.id ?? null });
  }

  /** Stops serving, and ends every agent with the server. What they were doing is saved already. */
  async stop(): Promise<void> {
    const { flows, repositories, plan, heavy, holdWatch, http, agents, database } = this.parts;
    flows.close();
    repositories.stop();
    plan.stop();
    heavy.close();
    holdWatch.stop();
    await http.close();
    await agents.stopAll();
    database.close();
  }

  /** Claude's runtime is loaded only where it runs: tests with puppets never pay for it. */
  private static async claude(
    home: HomeFolder,
    { agents: { permissions, heavy } }: Settings,
    machine: Machine,
    filesFor: (work: string) => string,
  ): Promise<AgentRuntime> {
    const { ClaudeRuntime } = await import('../agents/claude/claude-runtime.js');
    return new ClaudeRuntime({ permissions, heavy }, machine, home.path, filesFor);
  }
}
