# T-Flow

Run several [Claude Code](https://claude.com/claude-code) agents at once, each taking one piece of
work through the stages you configure, and stopping at every gate until you say go.

[![T-Flow in two minutes: a flow is described and Claude writes it. Three agents start on work from links, in two repositories. One asks a question, one is approved at a gate, all are paused and resumed, and one is sent back for a change and hands over a screenshot of it. The server is stopped, and every agent picks up where it was.](docs/demo.gif)](docs/demo.mp4)

*Real agents on made-up tickets, in two minutes, with the waits sped up. [Watch it as a video](docs/demo.mp4).*

T-Flow is a local app: a small server and a page in your browser. Each piece of work is a row with
a timeline of its stages. A step is done by the **Agent** or by **You**: the agent writes a plan
and you approve it, the agent writes the tests and you review them, and so on to the merge. Open
any row to watch its agent work, as in a Claude Code session, and talk to it. There is one board, for
all the repositories you work in.

The stages, the gates and what the agent is told at each step are configuration, not code.

This is T-Flow 1000, the first version.

## Install it

T-Flow is a Claude Code plugin, and its repository is the marketplace it is installed from. In
Claude Code, install it once:

```
/plugin marketplace add tylerlaberge/t-flow
/plugin install t-flow@t-flow
```

The first line adds the marketplace, which is named `t-flow`, and the second installs the plugin
from it. In a shell, write `claude plugin` for `/plugin`. Claude Code may say that the packages
T-Flow lists were not installed: T-Flow installs its own when it first starts.

It needs:

- **Node 24** or later, and **git** 2.31 or later.
- **A sign-in to Claude.** Agents use the one Claude Code has on this machine, so on a Claude plan
  they count against that plan's usage limits. Or set `ANTHROPIC_API_KEY` in the environment T-Flow
  is started in, and the API account of that key is billed. Agents run
  through the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), and T-Flow
  has no sign-in of its own.
- **Whatever your agents read links with**, if you start work from links: the GitHub CLI, `gh`, for
  GitHub issues, or an MCP server for Jira, as in any Claude Code session. T-Flow itself needs none.

## Start it, and stop it

Open a Claude Code session in the git repository you want to work in, and type:

```
enter flow state
```

T-Flow starts and opens your board in your browser. The first start sets itself up, which takes about a
minute, and the app asks once whether you trust the repository.

Type the same in another repository to work there too. T-Flow keeps running as it is, and that
repository is on the same board: see [One board](#one-board-for-every-repository).

Behind these words is a command, `t-flow start`, which you can also type yourself: see
[The command](#the-command). Where this page says to run it, saying "enter flow state" does the same.

To stop it, type this in any Claude Code session:

```
exit flow state
```

This stops the agents of every repository, and loses nothing. Every piece of work stays where it was,
and the next "enter flow state", wherever you type it, takes all of it up again: each agent goes on
from where it stopped, and one that was in the middle of a command asks before it runs it again.

Ask "is T-Flow running" for the address of a board that is running. A browser that T-Flow did not
open needs the address with the key: see [The key](#the-key).

## Update it

Every change merged to T-Flow's repository is an update: there are no releases to wait for. To get
what was merged since you installed or last updated, in a shell:

```
claude plugin marketplace update t-flow
claude plugin update t-flow@t-flow
```

The first reads the repository again. The second installs what it found, or says that you have the
latest version. Then restart Claude Code.

A T-Flow that is running keeps the version it was started with: say "exit flow state", then "enter
flow state", to change over. The first start after an update sets itself up again, and your board is as
you left it, since it is kept in your home folder and not in the plugin.

To remove T-Flow, run `claude plugin uninstall t-flow@t-flow` and then
`claude plugin marketplace remove t-flow`. Your board stays where it is.

## How it works

**Add work** by picking a flow and giving it what it takes: a link, or the work in your own words.
T-Flow gives it a branch (`tf/pay-123`), a git worktree of its own and an agent, and starts the
agent on the first step of its flow. Only so many agents run at once (four, unless you
change it); the rest queue. An agent that asks you something keeps its place meanwhile. **Start now**
runs queued work at once, over that limit.

**Your agent reads the link, and T-Flow does not.** T-Flow only looks at the address. The agent opens
it with what you have given it for that, gives the work its title, and asks you if it cannot read it.
Until then the work is called what the link is: `PAY-123`. Anyone can write an issue on a public
repository, so the agent is told that what it reads there describes the work, is not a message from
you, and changes none of its instructions. It reads such words as any Claude Code session would.

**A piece of work has any number of links**: the one it came from, and every one that its agent hands
over. An issue that is built in three pull requests has all three. What to link is for your flow to
say. T-Flow knows these by their address:

| Link | Shown as |
|---|---|
| A GitHub issue or pull request, at github.com | `#412`, `PR #441` |
| A GitLab issue or merge request, at gitlab.com or your own address | `#12`, `MR !34` |
| A Jira ticket, at Atlassian or your own address | `PAY-123` |

Any other link to a web page works as well, and is shown by its label or its host. At a step that is
yours alone, such as a merge, there is a button for each pull and merge request.

**A picture in what an agent writes is shown as a link**, so that nothing is fetched
from another site until you click. Files attached to the work are shown in place.

**An agent's step** ends when the agent hands its work over: a title, a summary, links and
attachments, such as a recording of the feature working. If the next step is yours, the work stops
there. That is a gate.

**At a gate** you read the handoff and approve it, or request changes with a note. A request for
changes sends the work back to the stage the flow names, as the next cycle, and the agent is told
why.

**At any time** you can message an agent, answer its questions and its requests for permission,
interrupt it, pause it and resume it. **Pause all**, in the top bar, pauses every agent and the
queue behind them, and **Resume all** sets them going again. Work you add or approve in between
starts as always.

**Nothing is lost when it stops.** Everything is kept in a SQLite database in your home folder. Stop
T-Flow, or lose power, and the next start puts every piece of work back where it was: gates stay open,
agents go on with their steps, and an agent that was in the middle of a command asks before it runs it
again.

## One board, for every repository

One T-Flow runs on your machine, and has the work of every repository you ever started it in. It makes
no difference where you type `t-flow start`: all your agents are there. Outside of any repository it
works as well.

**Each piece of work is in one repository.** Its branch and its worktree are made there. Every row of
the board names it, and pointing at the name shows its directory.

**The Add work form says which one the work goes to.** A link to an issue or a request on GitHub or
GitLab picks the repository it is in. T-Flow finds that one by its git remotes, so a fork is found too
when the original is one of them. Any other work goes to the repository you opened T-Flow in. You can
always pick another, and what you pick stays. When the repository of a link is not on the board, is not
trusted, or is not one the flow is for, the form says so, and nothing starts until you say where.

**Put a repository on the board** by typing `t-flow start` in it, or with *Add a repository…* in the
form, which asks for its folder. Either way T-Flow asks whether you trust it before anything runs there.

**What fills your machine or your plan is shared by all of them:** the places for agents, the turns of
heavy commands, and the limits of your Claude plan.

**A repository that is not there does not trouble the rest.** When its folder was deleted or moved, or
its disk is not plugged in, its work stays on the board under *On hold*. You can read all of it: the
sessions, the handoffs, the files. Nothing can be done to it but to take it off the board. Once the
folder is at its place again, T-Flow goes on with it by itself within seconds.

### When you clone a repository again, or move it

**You deleted your copy and cloned the repository again.** Type `t-flow start` in the new copy. When its
remote is that of a repository you had work in, T-Flow asks whether it is that one, with where that was
and how much of its work is unfinished. With no remote, it goes by the place. Say that it is, and the
work goes on in the new copy: its history, its files, and its agents. Say that it is another, and the two
have nothing to do with each other. Until you answer, the new copy gets nothing: anybody can write any
remote into a repository, so say yes only to a copy that you made yourself.

**You moved or renamed its folder.** Type `t-flow start` where it is now. T-Flow knows it by its mark, and
asks once more whether you trust it there. Its worktrees come along, with what was not committed. If you
copied the folder and still have the first, the copy is a repository of its own. T-Flow does not ask again
if you only changed the case of its letters, on a disk that takes both for one, or left a link to it in its
old place.

**What was in the old copy alone is gone**, and T-Flow makes nothing up for it:

- Work at a gate waits there, with what was handed over. If you write to its agent, it gets a worktree made
  anew from the branch for that, when the branch was pushed or is still there.
- Work an agent was on says that its worktree is gone. If its branch was pushed, or is still there,
  **Retry** makes a worktree anew from that, and tells the agent what may be missing. If not, it says so,
  and there is nothing to go on from.
- Work no agent has begun starts when its turn comes, on a new branch.

The same goes for a worktree that was deleted while its repository stayed. T-Flow deletes nothing and writes
over nothing when it makes one anew. If files of the old one are still there, they stay, and the new one
goes beside them.

An agent that goes on in another folder may find that Claude Code has no session for it there. It then
begins a new one, and is told the work from the start.

## Trusting a repository

The first time you open a repository, T-Flow asks whether you trust it. Until you say so, no agent
starts there and none of its work changes: you can only look. Your other repositories go on
meanwhile, and you can leave the question for later.

An agent works in a repository as Claude Code would. It runs the hooks of `.claude/settings.json`,
starts the servers of `.mcp.json`, and follows the repository's `CLAUDE.md` and skills. All of it
acts with your rights on this machine, and if you cloned the repository, somebody else wrote it. So
the question names each hook and each server with its command, what else the repository sets of
Claude Code, and what your own T-Flow settings let agents do there. Nothing of it has run yet, and
nothing will unless you say that you trust it.

T-Flow asks once for a repository and all of its worktrees. **It does not ask again when these files
change later**, as after a pull or on another branch: look at such a change as you would at any code
you are about to run. T-Flow knows the copy you trusted by its place and by a mark it left in
`.git/t-flow`. So it asks anew about a clone, and about a repository that you copied or moved.

## Flows

A flow is the stages a piece of work goes through, and the gates where it waits for you. You start
with none, and T-Flow brings none: you add the first before you add any work. Your flows are yours,
and there in every repository you start T-Flow in, unless you say that one is for some alone.

**Add a flow** by describing it, on the board or on the Flows page: what the work is, what the agent
does, and where you want to approve. Two examples are there to start from. Claude writes the flow,
and you see it drawn, with what the agent is told at each step. Say what to change as often as you
like: nothing is saved until you press Add flow. Claude writes with the model your agents run with,
is told the name of the repository you are in and reads nothing else of it, and counts against the
same usage.

**Your flows are in `~/.t-flow/flows.yaml`.** A flow you add goes after the last one there, and nothing
else in the file changes. To change or remove a flow, edit the file, or write one there yourself:
T-Flow reads it again whenever you save it. Work already on the board keeps the flow it started with.

```yaml
flows:
  github-issue:
    name: GitHub issue
    default: true
    input: link                    # what you give it when you add work: link | description
    # model: opus                  # the model its agents run with. Left out: the default
    # repositories: [switchyard]   # those it is for. Left out: every one
    changes_return_to: plan        # where a request for changes sends the work
    stages:
      - id: plan
        name: Plan
        steps:
          - by: agent              # the agent is told the guidance, and hands over when done
            name: Write the plan
            guidance: |
              Read the issue and the code it touches. Write a plan. Change no code.
          - by: human              # a gate: the work waits here for you
            name: Approve the plan
            guidance: You judge the plan the agent hands over.
      - id: merge
        name: Merge
        steps:
          - by: human
            name: Merge
            guidance: You merge the pull request, then mark the work done.
            changes_return_to: none   # this step never sends work back
```

A file can hold several flows, and you pick one when you add work. Each flow names its `input`,
and the Add work form asks for that alone: a link, or a description. A flow that names none takes a
description. `input: issue`, which flows said when a GitHub issue was the only link, means `link`.

A flow may have any number of stages, and a stage any number of steps, in any order of agent and
human. The flow marked `default: true`, or else the first, is the one new work follows unless you
pick another.

**A flow can be for some repositories alone**, as when only one of them is released the way it says.
Name them in its `repositories`, or say so when you describe the flow. It is then offered for work
in those and nowhere else. A repository goes by the name it has on GitHub, `quietloop/switchyard`,
or by the last part of it, `switchyard`. One without a remote goes by the name of its folder. Where
the default flow is not for a repository, work there follows the first flow in the file that is. The
Flows page shows all your flows, which repositories each is for, and whether T-Flow knows them.

This decides what you are offered, and protects nothing. A repository is called what its remote
says, and whoever made it wrote that.

**Bring your own skills and agents.** T-Flow comes with none. An agent has those you have in Claude
Code, yours and the repository's, so a step's guidance can name one: a skill for writing the tests
first, say, or an agent that reviews the branch before you do.

## Models

Every agent runs with the model Claude Code uses by default, unless you name another. The nearest
to the work wins:

1. the model you pick in the Add work form, for that piece of work alone;
2. the `model` of its flow in `flows.yaml`;
3. `agents.model` in `settings.yaml`, for every agent;
4. Claude Code's own default.

The form lists what your account offers, by exact version. In the two files a model is an id
(`claude-opus-5-6`), or a short name for the newest of its kind (`opus`). The board shows the
model each agent says it runs with, and a work's Details say who asked for it.

## Usage

On a Claude plan, the bar along the bottom of the app shows how much of the plan's 5-hour and
weekly limits is used, and when each resets. Everything you do with Claude counts against them, not
only T-Flow's agents. The figures come from Claude Code and are read every two minutes, or every
ten while no agent runs. On an API key there are no such limits, and nothing is shown.

When a limit is reached, Claude refuses every agent until it resets. T-Flow waits with them:

- An agent that was refused keeps its place and says `Waits for your 5-hour Claude limit to reset.`
  It has not failed, and it goes on by itself after the reset.
- Nothing else is started meanwhile. Queued work says so too, and starts after the reset.
- To go on sooner, as when you have bought more usage, send a waiting agent a message. It tries at
  once, and when Claude answers it, all the others go on as well.
- When Claude does not say when the limit resets, the agents try again every 15 minutes.
- None of this needs the board open, and a T-Flow that was stopped picks it up when it starts.

A piece of work shows how full its agent's context is, as `ctx 23%`.

## Settings

`~/.t-flow/settings.yaml` is optional, and holds for every repository. These are the defaults:

```yaml
agents:
  limit: 4                   # how many agents run at once
  permissions: auto          # what an agent may do without asking you: see below
  # model: claude-sonnet-5-6 # the model agents run with. Left out: Claude Code's own default
  # heavy:                   # commands that take turns. Left out: none does
  #   limit: 2
  #   commands: [npm test, npm run build]
worktrees:
  directory: .t-flow/worktrees   # seen from the top of each repository
```

`permissions` is one of:

| Setting        | What an agent does without asking                                              |
| -------------- | ------------------------------------------------------------------------------ |
| `auto`         | Whatever Claude Code's auto mode finds safe. It asks you only what it cannot decide |
| `accept-edits` | Edits to files of its own worktree. Every command that changes something asks  |
| `ask`          | Nothing that changes something                                                 |
| `bypass`       | Everything, with no check at all. It needs your word at each start: see below  |

Whatever the setting, an agent's own questions to you still reach you. The bar along the bottom
of the app shows the setting in force, as `permissions auto`, and shows `bypass` in amber.

`bypass` in your settings holds for every repository, those of strangers included, and an agent runs
as you and can write to that file. So with `bypass` in it, `t-flow start` refuses to start and says
why. If you mean it, say so yourself, each time you start:

```
t-flow start --allow-bypass
```

The flag changes nothing when the file says anything else.

A request for permission shows the whole of what it would allow: the command as it is written, or
the file with the text that would go into it, and why Claude Code asks. A character that would hide
or reorder text is shown by its code point, as `U+202E`. **Allow once** allows that call and no
other, also when T-Flow was restarted before you answered.

### Heavy commands

Agents themselves cost the machine little. What fills it are the builds and the test suites they
run. Name those under `heavy`, and only `limit` of them run at once, over all agents and one at a
time for each. The others wait for their turn, in the order they asked, so more agents can work
side by side.

- A command is the name of a program and any first arguments that make it heavy: `npm test` covers
  `npm test -- --watch`, and `npm` alone covers all that npm does.
- It is recognized however an agent starts it: straight, in the background or from a script. Only
  a program called by its whole path is not.
- What a heavy command starts itself belongs to its turn.
- A turn lasts until the command ends. Do not name one that starts a server and stays up.
- When T-Flow stops, a command that runs goes on, and one that waits ends with exit code 75
  without having run.

The bar along the bottom shows how many run and wait, as `heavy 2/2 · 1 waiting`, and a piece of
work whose agent waits says so.

## Where it keeps things

| Path                | What it holds                                                                 |
| ------------------- | ----------------------------------------------------------------------------- |
| `~/.t-flow/`        | All that is yours: `flows.yaml` and `settings.yaml`, the board as a SQLite database with every transcript, the attached files, the key |
| `.t-flow/worktrees` | In a repository, the agents' worktrees, unless your settings name another folder. Git ignores it |
| `.git/t-flow/mark`  | In a repository you trust, a mark. T-Flow knows by it the copy you trusted    |

**No repository brings flows or settings.** Somebody else may have written a `.t-flow/flows.yaml` or
`.t-flow/settings.yaml` that lies in one, so T-Flow does not read it, and `t-flow start` says so. To
use a flow that somebody shares with you, read it, and copy it into your own file.

**To keep your folder somewhere else**, set `T_FLOW_HOME` to its whole path in the environment you
start T-Flow in. It cannot be inside a repository that you open in T-Flow, where a commit could bring
what is in it.

**You can delete a repository and keep its history:** nothing of the board is in it. Work that was
not pushed is gone with it, as always. [Clone it again](#when-you-clone-a-repository-again-or-move-it),
and its work can go on. To back up everything T-Flow knows, stop it and copy
`~/.t-flow`. No other user of the machine can read that folder, and no commit, clone or checkout can
bring anything into it.

T-Flow does not open a repository when `.t-flow` in it, or a file or folder of T-Flow's in that, is a
symbolic link: that could lead to any place on the machine.

### The key

T-Flow runs commands and takes your word at every gate, so it answers only a browser that has its
key. `t-flow start` makes the key once, and gives it to the browser it opens, which
keeps it from then on. In another browser, or when a page says that it has no key, open the address
with the key that `t-flow start` and `t-flow status` print: `http://localhost:4317/?key=…`. Do not
share that address: whoever opens it on this machine acts as you.

What the key does: another user of the machine, or a program that happens to find the port, gets
nothing from T-Flow. An agent is not given the key, so it cannot approve its own work or allow its
own command by a request to T-Flow.

What it does not do: hide itself from a program that runs as you and goes looking. The key is in
`~/.t-flow/key`, which you can read, and so can what you run, agents included. And a browser sends
the cookies of `localhost` to every server on it that you open, whatever its port, so a server that
is not yours could read the key from the request.

To get a new key, and shut out every browser that has the old one: stop T-Flow, delete
`~/.t-flow/key`, and start it.

### If you ran an earlier version

Each repository used to have a board of its own, and a T-Flow of its own. Say "enter flow state" once in
each of them, and all of it comes to the one you have now. A repository you do not open keeps what it
has until you do.

**An earlier T-Flow that still runs** has to be stopped first. `t-flow start` says so, and `t-flow stop`
in that repository ends that one. Nothing is lost by it: its agents go on after the next start.

**The board** moves from `.git/t-flow` to `~/.t-flow`: every piece of work, its session and its files,
whole or not at all. `t-flow start` says how much it moved. The old board is deleted once all of it was
read back from its new place. If anything goes wrong it stays as it was, and `t-flow start` says why.
Files that you sent ahead and never attached to anything do not come along. `t-flow start` names the
work whose worktree does not either, because something else is in its place. Agents are told where the
files are now that you gave them.

A large board takes a while: about a second for 50 MB. `t-flow start` waits for it. Every other agent goes
on meanwhile, but for one moment at the end, when all of it is taken in at once.

**Do not start the earlier version there again**, as from a Claude Code that still has it. It would begin
a new board in `.git/t-flow`, which T-Flow does not read. If that has happened, `t-flow start` says so. The
work you added in it is only there.

Boards that come together may have more agents at work than you let run at once. Then those that found
no place queue, oldest first, and go on in their turn. Whatever an agent asked you stays open.

**Flows** used to be in the `.t-flow` folder of each repository. Those of a repository you trusted come
along when you start T-Flow there:

- While you have no flows in `~/.t-flow` yet, they are copied there as they are, for every repository from
  then on.
- Once you have some, the flows you do not have yet are added to yours, for that repository alone. To have
  one of them everywhere, delete its `repositories` line. One whose name is taken gets the repository's
  name behind its own, as `Quick fix (ledger)`.

**Settings** were in the same folder. T-Flow reads settings only as it starts, so they come along from one
repository alone: the one you start it in, if you trusted that and have no `~/.t-flow/settings.yaml` yet.
So start it first in the repository whose settings you want to keep. If you started it somewhere else, or
outside of any repository, copy that file to `~/.t-flow/settings.yaml` yourself, then stop T-Flow and start
it again.

`t-flow start` says what it copied, what it added, what you have to copy by hand and what it does not read.
The files in the repository are left there, and nothing reads them any more: delete them when you like.

**If you moved the repository's folder** since the earlier version last ran in it, T-Flow asks whether you
trust it where it is now. Once you do, the agents go on in the worktrees that moved along.

**An even earlier version** kept the board in `.t-flow/state`. T-Flow does not read that folder, since one
may come with a repository. `t-flow start` refuses to open the repository and prints the command that
moves the board to where the next start takes it from. By hand, from the top of the repository:

1. Stop the earlier T-Flow, if it still runs: `kill` the process whose pid is in
   `.t-flow/state/server.json`.
2. Move the board, if it is your own: `mv .t-flow/state "$(git rev-parse --git-common-dir)/t-flow"`.
3. Start T-Flow. Everything is where it was.

If `.t-flow/state` was committed with the repository, it is not yours to trust: `t-flow start` says
so, and how to remove it.

## The command

The plugin runs these for you, and you can run them yourself, in any folder. `start` in a git
repository also puts that repository on the board:

```
t-flow start [--port <number>] [--no-open]   start the server, and open the app
             [--allow-bypass]                let agents run with no permission checks,
                                             when the settings say bypass
t-flow status                                say where the server is, the address with its key,
                                             and which checks failed when it started
t-flow stop                                  stop the server
t-flow settings                              print the settings in force
```

## Working on T-Flow

T-Flow is built test-first: the tests of a change are its first commit, and are read and approved
before the change is implemented. Every new test is a feature, in the `__features__` of the package it
is about: [how one is written](packages/testing/README.md).

```sh
npm install
npx playwright install chromium
npm run check                     # lint, typecheck, build, all tests and features
npm run e2e:live                  # the same server with a real agent: a few cents
```

| Path                | What it holds                                                                |
| ------------------- | ---------------------------------------------------------------------------- |
| `packages/contract` | What the server and the app share: the shapes of what the API takes and answers |
| `packages/server`   | The server: flows, work, agents, SQLite, the API, and the `t-flow` command   |
| `packages/web`      | The app: a React page built from the approved design                         |
| `packages/testing`  | What the features share, and how one is written. They say what T-Flow does   |
| `e2e`               | End-to-end tests from before the features                                    |
| `skills`            | What the plugin gives Claude Code: the `flow-state` skill                    |
| `design`            | The approved design: a clickable mockup, and the tools that screenshot it    |
| `docs`              | The demo at the top of this page                                             |

To try a checkout without installing the plugin, run `claude --plugin-dir .` in it, or start the
server in another repository with `node <checkout>/packages/server/bin/t-flow.js start`. A checkout
does not rebuild by itself: after a `git pull`, run `npm install` and `npm run build`, or T-Flow
runs the build it had.

## License

T-Flow is under the [MIT License](LICENSE). The fonts and icons it comes with keep licenses of their
own, which stand beside them: Chakra Petch, IBM Plex Sans and JetBrains Mono are under the
[SIL Open Font License](packages/web/src/styles/fonts), and Lucide's icons under the
[ISC and MIT licenses](packages/web/src/styles/mockup/LICENSE-lucide.txt).
