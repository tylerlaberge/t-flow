# T-Flow

A local app that runs several Claude Code agents at once, in any of the developer's repositories, each
taking one piece of work through configured stages and stopping at every gate until the human
approves. It is a Node server, a React page, and a Claude Code plugin that starts them.

- `README.md`: what it is, and how to run and configure it. Keep its commands working.
- `packages/testing/README.md`: how a feature and its steps are written, and where they live. Every new
  test is a feature. Read it before you write one.
- `e2e/README.md`: the end-to-end tests from before the features, and the order to read them in.
- This file: how T-Flow is designed and the rules for changing it. Keep it to what holds now.

## Design

**The flow is configuration.** `~/.t-flow/flows.yaml` names what a flow takes as its input (a
link or a description), the stages, the steps, who does each (`agent` or `human`), what the agent is
told, and where a request for changes returns. The Add work form asks only for what the chosen flow
takes. A piece of work keeps the flow it was added with.

**T-Flow brings no way of working.** The plugin holds one skill, the one that starts T-Flow. How
tests are written, or whether an agent reviews the work, is for the developer's flows to say, with
skills and agents of their own, and nothing in T-Flow assumes one.

**It brings no flows either.** There are none until the human adds one, and that is a state, not a
problem: a flows file that is missing, or holds none, reads as no flows. `FlowDrafts` has Claude
write a flow from a description. `FlowRequest` is all Claude is told, since it gets no tools and no
file, and the manual in it is the one at the top of a flows file. `LoneFlow` reads the answer by the
rules of the file, and one that breaks a rule goes back to Claude with every problem. A draft is
stored nowhere: the human sees it, and only `FlowsFile.add` saves it. `FlowsText` puts it in as
text, because the file is the developer's, comments and all.

**A flow may be for some repositories alone.** It names them in `repositories`, and `flowIsFor`, in
the contract, is the one rule for the server and the app: the whole name or its last part, in any
case. Where the default is not for a repository, work there follows the first flow that is
(`FlowsFile.pick`, `FlowsStore.followedIn`). A flow's repositories decide what is offered and are no
safeguard: a repository is called what its remote says, and whoever made it chose that. One that
calls itself `quietloop/switchyard` is offered that flow, and no more. Claude is told the name when
it writes a flow, in one line, and only of a repository that is trusted. Work keeps the flow it was
added with, whatever is named later.

**The nearest model wins.** The one picked for the work, its flow's, the settings', then Claude
Code's own default: `ModelChoice` decides it, for the agent and for what the app says. The model a
piece of work shows is the one its agent reports, which may be another.

**Usage is what Claude Code says it is.** The plan's limits and an agent's context are asked of an
agent's own process, with no call to the model. The SDK does not promise the shape of the limits:
`PlanLimits` reads what it knows and otherwise tells of none, so nothing else may depend on them.

**Heavy commands take turns.** The settings name the commands that fill the machine and how many run
at once. T-Flow does not read an agent's tool calls for them, since a script or a background job
would slip by: `HeavyPrograms` puts a stand-in for each program first on the PATH of an agent's
shell, and `take-turn` holds a connection to the server for as long as the real one runs. The
connection is the turn, so `HeavyTurns` stores nothing and a killed command frees its place.

**The server owns the agents.** Each piece of work gets a branch, a git worktree and one agent,
run through the Claude Agent SDK. The Claude Code session that starts T-Flow only starts the
server: it runs no agent itself, so agents outlive it and are picked up again after a restart.

**An agent may wait for its own command.** One that ends its turn while something it started still
runs in the background is at work, not stopped: Claude Code wakes it when that ends, and `Turns`
tells such a turn from one T-Flow asked for. `WakeWatch` tells the human when it never wakes.

**A reached limit of the plan holds every agent up, and is no failure.** One `PlanHold` stands, in
the database, until the limit resets: `Places` gives out no place while it does, and `HoldWatch`
ends it. A piece of work whose agent was refused is still `working`, with `planLimit` saying that
it waits. An agent set to work all the same `tries`: the first thing it does proves that Claude
answers again, and ends the hold for all.

**An agent may have to go on without its session.** T-Flow keeps the id of a Claude Code session, and asks
for it by that wherever the agent works now. Claude Code keeps sessions by folder and not for ever, so it
may not have it. `ClaudeAgent` then begins a new one, and tells it the work itself (`introduction`) before
what it was to be told: nothing else in T-Flow knows of it but the transcript. A gate is no step of the
agent's: whatever it is told while the work waits at one says so, and never what the gate asks of the human.

**Every change is a move.** A human approves, an agent hands over, the server takes over what an
earlier one left: each is one `Move`. The domain decides in memory, everything is saved in one
SQLite transaction, then the app is told through the stream of events, then agents and worktrees
are told. Whoever asked for the move waits for all of it in the repository they asked about, and only
for a while for what it set off in others: `FollowThrough` does each repository's by itself.

**The agent runtime is a port.** `AgentRuntime`, `AgentSession` and `AgentListener` are all
T-Flow knows of an agent. The runtime also writes a text on request, with no agent: a flow. `claude` fills the port with the Agent SDK. `puppet` fills it for the
tests, which say what each agent does, and only where the environment has `T_FLOW_PUPPET=1`.

**One board and one server, for every repository.** All of it is in the `HomeFolder`, `~/.t-flow` or
where `T_FLOW_HOME` says. `HomeLock` makes sure that one server has it: a lock of the system's, which
ends with the process however that ends, so the note in `server.json` proves nothing and nobody is
sent the key by it. `t-flow start` takes the lock, or has the server that holds it open the
repository it was typed in (`RunningServer`, `Openings`). The app puts one on the board the same way,
by a folder that the human types.

**A piece of work is in one repository**, for good, by the id that has in the register. A request names
a repository as `?in=<id>`, and need not while there is one. `RepositoryOnBoard` is all T-Flow has of
one: its record, how it stands, and what T-Flow works in it with. It stands `ready`, `not-trusted` or
`not-there`, as it was found when it was last looked at: at each start, before anything is done in it,
and every few seconds. When one comes to be `ready` its work is taken up as at a start, and when it is
no longer its agents are let go. A disk that does not answer is only slow for a minute, and nothing new
is done there meanwhile.

**A new copy is a stranger until the human says otherwise.** Whoever made it can have it name any remote.
So `Offers` only says which repository of the board it may be: one the human trusted, whose own copy is
gone, with the same remote, or at the same place where neither has one. The human's answer names that id,
and `Answers` works the offer out once more from what is on the disk, so that the answer can name nothing
else and holds for the copy that is there. Then that repository is at the new place and the newcomer is off
the board, in one transaction. Before it the newcomer has nothing of the other: no work, no files, no
session, no trust. A repository whose folder was moved is known by its mark (`Repositories.movedTo`), and is
still to be trusted where it is now: its row in `trust` names the old place until then. One whose place is
only called something else, by the case of a letter or since a link leads there, was not moved:
`Repositories` calls it what its disk does at every look, its trust and its worktrees with it. An answer
and an opening at one place are taken one after the other (`InTurn`).

**What is gone is said, and not made up.** An agent works in the worktree of its work, and `Workplaces` says
whether that is there: when agents are taken up, before one starts, and when failed work is tried again.
When it is gone the work fails with what is gone and what there is to go on from. Only the human has a
worktree made anew, from the branch as it is or as it was pushed: with Retry, or at a gate, where there is
no Retry, by writing to the agent. Only work that no agent was ever on (`agentReference`) begins by itself.
`WorktreeKeeper` deletes nothing for that and writes over nothing: files in the way stay, what git has of a
worktree that is on a disk which is not plugged in stays, and no work gets a branch or a place that other
unfinished work has (`Claims`).

**What the human said reaches the agent, or they still have it.** An instruction, an answer with its
question or a message that could not reach the agent, or whose repository went at that moment
(`couldNotHear`), stays in the `briefing` of the work and is told once, when it is set going or taken up
again. At a gate there is nothing to set going: a message there that fails is marked so, for the human to
send again, and one that cannot reach anybody is refused before it is sent.

**What the board does by itself, it does for the repositories that are `ready`.** Whatever counts
agents, starts them or walks over all work asks for `Repositories.ready` and passes it to the
`WorkRepository`, which has no such query without it. The work of the others is on hold: it is shown,
holds no place, and waits on nobody. `notOnHold` is for showing. One repository may not harm another:
none is waited for longer than a moment, and what goes wrong with one is told in the log. An agent
that was to start on a disk that may only be slow starts once that answers: `Repositories.isReady`
waits, and an order that comes too late is put off (`NotNow`), since its work is taken up again later. The
failure of an agent whose disk turns out to be gone is dropped.

**No more agents work at once than the limit,** whatever comes together: a start, a board that arrives, a
repository that is trusted or is back. `Restoration` counts those that ask first, since a question stays
in front of the human, then lets those go on that worked, oldest first, and queues the rest. Where more
ask than there are places, whoever is answered queues with the answer (`Standing.keepsItsPlace`), and an
answer to work that is paused or queues is kept with its question. A repository that goes away gives its
places to whoever waits. The
one exception is the human's own: Start now gives a place beyond the limit, `overLimit`, which costs
nobody else theirs.

**A board from before moves whole, or stays.** An earlier version kept a board in each repository, in
`.git/t-flow`. `BoardMove` holds that file so that nobody can open it (`OldBoard`), puts all of it
together beside the board, takes it in by one transaction, reads it back from the disk, and only then
deletes the old one. It can be cut off at any moment: `putRight` sees to what is left at the next start.
The server serves everybody meanwhile, so all but that transaction is done a piece at a time. Paths of
attached files change with it: `withNewPlaces` writes them anew in what an agent has yet to be told, and an
agent that knew the old ones hears the new with its next instruction (`notice`).

**What lies in a git folder may be anybody's.** No commit brings it, but a folder that was packed up with
its `.git` does. So nothing in `.git/t-flow` is followed (`StateFolder.refuseLinks`) or believed. A
program of its own opens an old board first, with a time limit (`lookFirst`), and one that is made of
anything but the tables T-Flow makes, or has more rows than years of work leave, is refused before a row is
read (`old-schema`). `ArrivingBoard`
takes no row at its word: each belongs to the repository it came from, a worktree is one of that, a file
is the work's own, no number is larger than T-Flow can add to, and `rehearse` reads the one board as the
server will, with all of it in place and before it is saved. An id that is taken gets everything new
ids. The note of an earlier server gets no key of today's, and nobody is ended by it unless the system
says that the process is that server (`ProcessLook`). One thing is believed, as it was before there was
one board: an old board that says it is trusted at this very place. Whoever packs up such a folder and
guesses the path it will be unpacked at is trusted there.

**Flows and settings are the developer's, and no repository's.** They hold for every repository. The
home folder is refused inside a checkout of one, where a commit could bring it. `flows.yaml` and
`settings.yaml` in the `.t-flow` folder of a checkout may be anybody's: `FilesFromBefore` says that
they are not read. It takes them along to the home folder in one case, a repository whose trust an
earlier version was given, when the question was about those files too (`TrustFromBefore`), from a
checkout that git lists as one of it, and then follows no link and replaces nothing: flows are added
to those there are, and settings come with the start of a server alone, since they hold from there. The flows of a second repository
were never meant for the others, so each names that repository from then on, unless it named some
itself or is in your file already, word for word (`FlowsFile.takeIn`). None of it keeps a repository from
being opened: what cannot be added is named, to be copied by hand.

**The settings file may ask, and the person decides.** An agent runs as the developer and can write
`settings.yaml`, which holds for every repository. What would hand over the machine,
`permissions: bypass` and the puppets, is refused at the start until whoever starts T-Flow says so
too: `StartConsent` decides it, before anything is written or run, for settings that come along from
a checkout as well. The status bar shows the permissions in force.

**A link is known by its address.** `src/links/sites` has a file for each site that T-Flow knows:
GitHub, GitLab and Jira. Any other link is a page. T-Flow never follows one: the agent reads it, gives
the work its title with `name_work`, and is told that what it reads there is no message from the human.
Work has any number of links, first the one it came from and then what its agent hands over, and the
flow says what to link. Nothing in the core or the app may ask for a site by name, but the registry of
the sites and the names that the app writes for them.

**Outside words are quoted, and sent as composed.** What another program or person wrote, such as the
error or the command that `Instructions` repeats to an agent, is quoted, and marks the `Instruction`
with `holdsOutsideText`, which travels through the queue and the port. The Claude runtime sends such a message as
`client_composed`: typed, an `@path` in it would attach a file with no question asked, and a
`/name` would count as the human's. Anything else that brings outside text to an agent does the
same. What the human types is never marked.

**A permission shows the whole call.** `ToolInputs` reads a known tool by its own fields and any
other by its whole input, and what the words do not tell goes in the `rest` of its `AskedCall`:
nothing of a call may be left out, only a long text cut with its count. The app draws all of it
with `PlainText`, where no character can hide. An allowance is for one call, known by a hash of
its tool and input (`identityOf`), which T-Flow keeps with the question as its `reference`.

**The contract is the API.** `packages/contract` holds every shape the API takes and answers
with. The server fills them and the app reads them. A rule is in it only when
both have to go by the same.

**Only who has the key is answered.** There is one `ServerKey`, made once and kept in the home
folder. The address that `start` and `status` print carries it to a browser, which keeps it in
a cookie named for the port, and every route of the API asks for it. The browser that `start` opens
is given one of the `Passes` instead, good once and for two minutes, since anyone can read the
arguments of a running program. No agent is given the key, so that an agent cannot take the human's
place at a gate. A heavy command runs in an agent's shell and asks for its turn with a key of its
own, `forTurns`, which opens that one route.

**A repository is trusted once, by the human, before anything runs in it.** An agent runs what the
repository brings, and a stranger may have written it. Trust is in one copy: the one at this place
that has the mark T-Flow left in its git folder when the human said so. A clone in its place has none,
and is another repository unless the human says that it is this one. Until then the server only shows its work. Every route that changes
something says what about, in its `config`, and `ChangeGuard` asks the repository of that and no other;
the server does not start with a route that does not say. `TrustedRuntime` is the last door, before
every agent: `BoardPermit` looks once more whether the repository is ready, and whether the worktree is
one of it. The app asks, with what `Inventory` read in the repository's files as data. With other
repositories on the board the question can wait.

**An agent reads the files of its own repository.** Attached files are in `files`, each in a folder
named for its id. What an agent may read without asking is a folder of links to them for its
repository alone, `files-for-agents/<repository>`: `FileStore.pathFor` gives an agent that path, and
never the other.

**The app is drawn from the approved design.** Components draw what stores say, stores decide and
use services, and services wrap the API, the stream of events and the browser. Nothing polls.

**Three folders are called `t-flow`.** The `HomeFolder` holds everything, for the owner alone (0700,
files 0600). `StateFolder` is `t-flow` in the git folder that every worktree of a repository shares,
which no commit can bring: it holds the mark, and a board of an earlier version until that has moved.
`TFlowFolder` is `.t-flow` in a checkout, and holds the worktrees. A `.t-flow/state` there is of an even
earlier version or came with the repository: it is never read, and `FormerState` says what to do with
it.

## Layout

```
packages/contract   the API's shapes, shared by the server and the app
packages/server     the server and the `t-flow` command
  src/work          the domain: a piece of work and every rule of what may happen to it
  src/moves         the unit of change: decide, save, announce, follow through
  src/board         what the human does to work; src/session, handoffs, attachments beside it
  src/agents        the runtime port, the pool, and the `claude` and `puppet` runtimes
  src/flows         the flows file: read, validated, watched, added to; and Claude's drafts of a flow
  src/limits        the hold a reached limit of the Claude plan puts on every agent
  src/models        which model an agent is started with, and the ones there are
  src/workspace     git: branches and worktrees
  src/links         what a link leads to, by its address; one file for each site that is known
  src/store         SQLite and its numbered migrations
  src/access        the key: its file, its cookie, and the guard that asks for it
  src/repositories  the repositories of the board: how each stands, opening one, which one a new copy may
                    be, where agents work in them, and what a request may change
  src/trust         which copies the human trusts, and what a repository brings for them to judge
  src/upgrade       what earlier versions kept in a repository, and how it comes to the home folder
  src/http          the one HTTP server; src/events: the stream; src/cli: the command
  src/server        the composition root, the folders T-Flow keeps things in, and how the one server is
                    found
packages/web        the app
  src/services      the API, the stream of events, the browser
  src/stores        one store per view or part of one, and the pure classes they decide with
  src/views         the board, a piece of work, flows, the three forms that add, the frame around them
  src/styles/mockup the design's CSS, byte for byte as in design/mockup/css
packages/*/__features__   the features about that package, and their steps: developers, agents, maintainers
packages/testing    what the features share, and nothing of the product
  src/features      the world, the steps that both packages use, and the settings of the runner
  src               the harness: the temporary project, the server, the puppets, the API client, the pages
  fixtures, parity  what the harness starts from; which scenario covers each test from before
e2e                 end-to-end tests from before the features. Nothing new goes here
skills, bin, .claude-plugin   the Claude Code plugin
design              the approved mockup
```

## Commands

```sh
npm install && npx playwright install chromium
npm run check                          # lint, typecheck, build, unit tests, features, api and ui tests
npm run build                          # the features and the end-to-end tests run what was built
npm run features                       # all; -w @t-flow/server -- cycles for those with that in their path
npm run parity                         # whether each test from before is covered as its table says
npm run e2e:api -w @t-flow/e2e         # or e2e:ui; add -- test/api/cycles.e2e.ts for one file
npm run e2e:live                       # a real agent on a cheap model, by the features and the tests from before
npm test -w @t-flow/server             # unit tests from before the features; also -w @t-flow/web
npx biome check --write .
claude plugin validate .
```

## Rules

1. **Tests first.** A change to what T-Flow does starts with its tests, committed alone as the
   first commit and approved before anything is implemented. An approved test is never deleted,
   skipped or loosened to pass: when one is wrong, raise it. **Every new test is a feature,** and a step
   checks all that its words say and says all that it checks. Where the change makes a test from before
   the features wrong, that one is corrected too.
2. **No hard-coded stages.** Nothing may depend on a stage's or a step's name, id or count. The
   test flows are shaped differently on purpose.
3. **The domain decides, the edges translate.** `src/work` knows nothing of HTTP, SQL or
   processes. A route parses its input, calls one method and maps the answer to the contract. A
   refusal is a `Refusal` with an `ErrorCode`, mapped to a status in `http/error-replies.ts` alone.
4. **Repositories own the SQL**, and migrations are numbered files. Never edit one that shipped.
5. **Everything is saved before it is answered.** The server may be killed at any moment and
   must come back with every piece of work where it was.
6. **Logic lives in classes** with constructor-injected dependencies, one responsibility each,
   named for what they are. An abstract class is a port. One composition root per package. Inject
   `Clock` and `IdGenerator`; never read the time or make an id directly.
7. **`src/` holds one entry file and folders named for what their files share.** No `utils`, no
   `helpers`, no flat list of files.
8. **TypeScript:** strict, no `any`, no `as` or `!` except right after a runtime check. Variants
   are discriminated unions with exhaustive `switch`es. Everything from outside is validated at
   the boundary with zod: HTTP bodies, both YAML files, what `git` and the SDK give back.
   The server's relative imports end in `.js`; the app's carry no extension.
9. **The Agent SDK stays inside `agents/claude`.** No SDK type crosses the port.
10. **Only the developer may call the server.** It starts agents that run commands.
    `http/own-address.ts` refuses a request addressed to another host or sent from another site's
    page, and `access/key-guard.ts` one that does not show the key. A new route goes in
    `behindTheKey`, which guards it however its address is spelled, and says in `config.about` what it
    changes unless it only reads. The one route outside is that of
    heavy commands. Never give the key to an agent, a log or an answer of the API.
    `http/security-headers.ts` holds what every answer tells the browser: no other site may frame
    it, and a page loads only what the server serves. Something new the app loads must be allowed
    there, and the UI tests fail on what it forbids. Text an agent wrote is drawn by
    `Markdown`, which fetches nothing: an image is a link.
11. **In the app, components use stores and stores use services.** A component never calls a
    service. A store never touches the DOM, `fetch` or the router, and every decision a screen
    makes is a computed value on a store. Find things in tests as a person does, by role and name.
12. **The design's CSS is not edited in the app.** What the app adds goes in `styles/app`.
13. **No file loosens a check on agents by itself.** A setting that would goes through
    `settings/start-consent.ts`, and needs a word that no file can hold: a flag typed at the start,
    or the environment.
14. **Nothing in the checkout is T-Flow's own, or the developer's word.** What T-Flow keeps and what
    the developer sets go in the `HomeFolder`, made for the owner alone. Nothing a repository brings
    may reach it unproven. What T-Flow must write in the checkout is named in
    `TFlowFolder.refuseLinks`, so that no link leads the writing elsewhere.
15. **Nothing of an agent runs before the trust.** No agent starts in a repository, no setting or
    server of it is loaded, and nothing of its work changes, until the human trusts it. git is asked
    things before that, and its config is the repository's: `Git` fetches nothing, and only
    `thatFetches`, which makes worktrees, may. A `GET` must only read. It is one question for a
    repository: it is not asked again when the repository's files change, and the README says so.
16. **Whatever runs over all work says for which repositories.** One server serves all of them, so a
    query, a loop or a wait that forgets this reaches work it may not touch, or holds up everybody.
    git always has a time limit, and to have none left is no answer: it throws.
17. **An error is no answer.** That nothing is there is one thing, and that the disk would not say is
    another. Ask through `system/what-is-there.ts`, which throws on the second: taken for the first, it
    has a board begun anew beside the one there is, or the developer's flows written over. A file that
    somebody else may have made is read with `readAsItLies`: no link, no pipe, and only so large.
18. **An id that names a folder is compared as disks do:** two that differ only in case are one folder
    on a Mac (`asDisksSeeIt`).

## Gotchas

- The system forgets every lock a process has on a file as soon as the process closes that file once,
  those of SQLite included. So nothing may open and close a database that this process holds, not even
  to read it: `OldBoard` reads by the one handle that it opened before the lock.
- Node waits, in `spawn`, until a program has begun in its `cwd`. On a network drive that lost its network
  that is for ever, and for the whole server. So nothing is started in a folder of a repository but an
  agent: `Git` goes there by `-C`.
- Node reads files on four threads, and a read on such a drive holds one for as long as it hangs.
  `packages/server/bin/threads.js` asks for more, which has to be done before the first file is read.
- `performance.now()` goes on while a Mac sleeps. What is to be counted is counted from look to look
  (`RepositoryOnBoard.isSilent`).
- The home folder is not there yet when the first upgrade looks for the earlier server. A program that has
  to run before `HomeFolder.prepare` is started in `/`.
- `fetch` gives up when it has heard nothing for five minutes. Whatever may take longer goes by `node:http`.
- git takes the `.git` file of a worktree at its word. One that is left over from a deleted repository can
  lead to what git has of another worktree by the same name, and git then says that both are that one:
  `WorktreeKeeper.fateOf` asks what git has where it thinks the worktree is.
- `git worktree prune` forgets every worktree that is not there now, those on a disk that is not plugged in
  too. Take back one by its path.
- `packages/server/bin/t-flow.js` loads `dist`, and the server serves `packages/web/dist`: build
  before running the features or the end-to-end tests, or they test the last build.
- The server and the app do not name `@t-flow/testing` as a dependency, which is on purpose: the first
  run of the plugin would then install Playwright and QuickPickle.
- Two Playwright runs at once clear each other's results: give each its own `--output`.
- Anything that runs `t-flow` outside of the tests uses the real `~/.t-flow` of whoever runs it. Set
  `T_FLOW_HOME` to a folder of its own to try something out.
- The live tests use this machine's own Claude sign-in and count against its usage. At a usage
  limit they stall until they time out, and do not fail fast.
- A message sent as `client_composed` comes without what Claude Code adds to a typed one, such as
  the list of skills: that follows the agent's first tool call.
- Biome leaves Markdown alone: it breaks a skill's frontmatter.
- The plugin is installed as a plain copy of this repository. `bin/t-flow` installs and builds it
  on the first run, so a new workspace or build step must work from a clean copy. It builds only
  when there is no build: a checkout that was pulled runs its old one until `npm run build`.
- Neither `.claude-plugin/plugin.json` nor the marketplace's entry names a version. Claude Code
  then takes the commit as the version, so every merge to `main` reaches those who installed
  T-Flow. With a version written there, `claude plugin update` answers "already at the latest
  version" until the text changes. `claude plugin validate` advises adding one: do not.
- Claude Code says at every install and update that the packages T-Flow lists were not installed:
  it stops at the workspaces in `package-lock.json`. `bin/t-flow` installs them.
