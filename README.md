# T-Flow

Run several [Claude Code](https://claude.com/claude-code) agents at once. Each takes one piece of
work through the stages you configure, and stops at every gate until you approve.

[![T-Flow in two minutes: a flow is described and Claude writes it. Three agents start on work from links, in two repositories. One asks a question, one is approved at a gate, all are paused and resumed, and one is sent back for a change and hands over a screenshot of it. The server is stopped, and every agent picks up where it was.](docs/demo.gif)](docs/demo.mp4)

*Real agents on made-up tickets, in two minutes, with the waits sped up. [Watch it as a video](docs/demo.mp4).*

T-Flow is a local app: a small server and a page in your browser, with one board for all your
repositories. Each piece of work is a row with a timeline of its stages. A step is done by the
**Agent** or by **You**: the agent writes a plan and you approve it, the agent writes the tests and
you review them, and so on to the merge. Open a row to watch its agent work, and to talk to it.

The stages, the gates and what the agent is told at each step are configuration, not code.

This is T-Flow 1000, the first version.

## Contents

- [Install](#install)
- [Start and stop](#start-and-stop)
- [Update](#update)
- [How it works](#how-it-works)
  - [Links](#links)
- [Repositories](#repositories)
  - [Trust](#trust)
  - [A repository you moved or cloned again](#a-repository-you-moved-or-cloned-again)
- [Flows](#flows)
- [Models](#models)
- [Usage limits](#usage-limits)
- [Settings](#settings)
  - [Permissions](#permissions)
  - [Heavy commands](#heavy-commands)
- [Where it keeps things](#where-it-keeps-things)
  - [The key](#the-key)
- [The command](#the-command)
- [Working on T-Flow](#working-on-t-flow)
- [License](#license)

## Install

T-Flow is a Claude Code plugin. It needs:

- **Node 24** or later, with npm, and **git 2.31** or later.
- **A sign-in to Claude.** Agents use the one Claude Code has on this machine, and count against
  that plan's usage limits. Or set `ANTHROPIC_API_KEY` where you start T-Flow, and that API account
  is billed.
- **A way for agents to read your links**, if you start work from links: the `gh` CLI for GitHub,
  or an MCP server for Jira, as in any Claude Code session.

In Claude Code:

```
/plugin marketplace add tylerlaberge/t-flow
/plugin install t-flow@t-flow
```

In a shell, write `claude plugin` for `/plugin`. Claude Code may say that T-Flow's packages were not
installed: T-Flow installs them when it first starts.

## Start and stop

In a Claude Code session, in the git repository you want to work in, type:

```
enter flow state
```

T-Flow starts and opens the board in your browser. The first start takes about a minute to set
itself up, and the app asks whether you [trust the repository](#trust). Type the same in another
repository to put it on the same board.

To stop, in any Claude Code session:

```
exit flow state
```

This stops the agents of every repository, and loses nothing: the next start takes all the work up
where it was. Ask "is T-Flow running" for the address of a running board.

## Update

Every change merged to T-Flow's repository is an update: there are no releases. In a shell:

```
claude plugin marketplace update t-flow
claude plugin update t-flow@t-flow
```

Then restart Claude Code. A running T-Flow keeps the version it was started with, so say "exit flow
state" and then "enter flow state". Your board is in your home folder, not in the plugin, so it is
as you left it.

To remove T-Flow, run `claude plugin uninstall t-flow@t-flow` and then
`claude plugin marketplace remove t-flow`. Your board stays.

## How it works

1. **Add work.** Pick a flow and give it a link, or the work in your own words. T-Flow gives the
   work a branch (`tf/pay-123`), a git worktree and an agent of its own.
2. **The agent does its step, and hands it over.** A handoff is a title, a summary, links and
   attachments, such as a recording of the feature working.
3. **The work waits at a gate**, which is a step of yours. Approve the handoff, or request changes
   with a note: the work goes back to the stage the flow names, as the next cycle, and the agent is
   told why.

And so on, through every stage of the flow. Along the way:

- **Up to four agents run at once**, unless you [change it](#settings). The rest queue, and
  **Start now** runs queued work over the limit.
- **You can step in.** Message an agent, answer its questions and its requests for permission,
  interrupt it, pause it and resume it. It reads a message at once, or right after the command it
  is in the middle of: **Send now** has it read then and there. **Pause all** and **Resume all**
  are in the top bar.
- **Nothing is lost when T-Flow stops.** Everything is saved in `~/.t-flow`. After a stop or a
  power cut, the next start puts every piece of work back where it was. Work whose agent was in the
  middle of a command waits for you to resume it.
- **When something goes wrong, the app says why**, where you asked for it. The bar along the bottom
  counts T-Flow's own errors, such as `2 errors`. Click it to read them, newest first, and to copy
  their details. T-Flow keeps them until it stops.

### Links

T-Flow only looks at a link's address. The agent opens it, with what you have given Claude Code for
that, and gives the work its title. Anyone can write an issue on a public repository, so the agent
is told that what it reads there describes the work, and is no message from you.

A piece of work has any number of links: the one it came from, and every one its agent hands over,
such as its pull requests.

| Link | Shown as |
|---|---|
| A GitHub issue or pull request, at github.com | `#412`, `PR #441` |
| A GitLab issue or merge request, at gitlab.com or your own address | `#12`, `MR !34` |
| A Jira ticket, at Atlassian or your own address | `PAY-123` |

Any other link is shown by its label or its host. At a step that is yours alone, such as a merge,
there is a button for each pull and merge request.

## Repositories

One T-Flow runs on your machine, with one board for every repository. Each piece of work is in one
repository, where its branch and its worktree are made.

- **Add a repository** by typing "enter flow state" in it, or with *Add a repository…* in the Add
  work form. T-Flow asks whether you [trust it](#trust) before anything runs there.
- **It needs a first commit**, since an agent's branch starts from the commit that is checked out.
  Until there is one, the Add work form says so and keeps what you typed.
- **The Add work form picks the repository.** A GitHub or GitLab link picks the repository it
  belongs to, found by its git remotes. Other work goes to the repository you opened T-Flow in. You
  can always pick another. When the form cannot tell, as when a link's repository is not on the
  board or not trusted, it says so, and nothing starts until you pick one.
- **Limits are shared.** The limit on agents, the turns of [heavy commands](#heavy-commands) and
  your Claude plan's limits count across all repositories.
- **A missing repository holds up nothing else.** When its folder is deleted or moved, or its disk
  is unplugged, its work stays on the board under *On hold*: you can read it, or take it off the
  board. Once the folder is back, T-Flow goes on with it by itself.

### Trust

The first time you open a repository, T-Flow asks whether you trust it. Until you do, no agent
starts there and none of its work changes. Other repositories on the board go on meanwhile.

An agent works in a repository as Claude Code would: it runs the hooks of its `.claude` settings,
starts the servers of `.mcp.json`, and follows its `CLAUDE.md` and skills, all with your rights on
this machine. So the question names each hook and each server with its command, before any of it
runs.

T-Flow asks once for a repository and all of its worktrees. **It does not ask again when these
files change**, as after a pull or on another branch: look at such a change as you would at any
code you are about to run. It does ask again about a clone, a copy, or a folder you moved.

### A repository you moved or cloned again

- **Moved or renamed:** type "enter flow state" where the folder is now. T-Flow knows it by a mark
  in its `.git` folder, and asks again whether you trust it there. Its worktrees come along, with
  what was not committed.
- **Deleted and cloned again:** type "enter flow state" in the new clone. If its remote is that of
  a repository you trusted whose folder is gone, T-Flow asks whether it is that one. Say yes only
  to a clone you made yourself, since anyone can write any remote into a repository. The work then
  goes on in the new clone.

What was only in the old copy is gone. Where a worktree is missing, T-Flow makes a new one from
the work's branch, if that is still there or was pushed to `origin`: for work at a gate when you
write to its agent, and for work an agent was on when you press **Retry**. It deletes nothing and
writes over nothing to do so.

## Flows

A flow is the stages a piece of work goes through, and the gates where it waits for you. T-Flow
brings none: add one before you add work. Your flows are the same in every repository.

**Describe one** on the Flows page: what the work is, what the agent does, and where you want to
approve. Claude writes the flow and the app draws it. Say what to change as often as you like:
nothing is saved until you press **Add flow**.

**Or write one** in `~/.t-flow/flows.yaml`, which T-Flow reads again whenever you save it. Work
already on the board keeps the flow it started with. Its row and its page name that flow, also once
the work is done.

```yaml
flows:
  github-issue:
    name: GitHub issue
    default: true
    input: link                    # what you give it when you add work: link | description
    # model: opus                  # the model its agents run with. Left out: the default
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

- **`input`** is what the Add work form asks for: a `link`, or a `description`. Left out, it is a
  description.
- **Stages and steps** come in any number, in any order of agent and human.
- **`default: true`** marks the flow that new work follows unless you pick another. With none
  marked, it is the first in the file.
- **`changes_return_to`** names the stage a request for changes sends the work back to, for the
  flow or for one gate. Left out, it is the first stage.
- **Skills and agents are yours to bring.** T-Flow comes with none. An agent has those you have in
  Claude Code, yours and the repository's, so a step's guidance can name one: a skill that writes
  the tests first, say, or an agent that reviews the branch before you do.

## Models

An agent runs with the first of these that is set:

1. the model you pick in the Add work form, for that piece of work alone;
2. the `model` of its flow in `flows.yaml`;
3. `agents.model` in `settings.yaml`;
4. Claude Code's own default.

In the two files, a model is an id (`claude-opus-5-6`), or a short name for the newest of its kind
(`opus`). The board shows each agent's model.

## Usage limits

On a Claude plan, the bar along the bottom of the app shows how much of the plan's 5-hour and
weekly limits is used, and when each resets. Everything you do with Claude counts against them, not
only T-Flow's agents. On an API key nothing is shown.

When a limit is reached, Claude refuses every agent until it resets, and T-Flow waits:

- A refused agent keeps its place and says `Waits for your 5-hour Claude limit to reset.` It has
  not failed, and goes on by itself after the reset.
- T-Flow starts nothing else meanwhile.
- To go on sooner, as when you have bought more usage, send a waiting agent a message. It tries at
  once, and when Claude answers it, the others go on as well.

## Settings

`~/.t-flow/settings.yaml` is optional, and holds for every repository. T-Flow reads it when it
starts: after a change, stop it and start it again. These are the defaults:

```yaml
agents:
  limit: 4                   # how many agents run at once
  permissions: auto          # what an agent may do without asking you: see below
  # model: claude-sonnet-5-6 # the model for every agent: see Models
  # heavy:                   # commands that take turns. Left out: none does
  #   limit: 2
  #   commands: [npm test, npm run build]
worktrees:
  directory: .t-flow/worktrees   # seen from the top of each repository
```

### Permissions

`agents.permissions` is one of:

| Setting        | What an agent does without asking                                              |
| -------------- | ------------------------------------------------------------------------------ |
| `auto`         | Whatever Claude Code's auto mode finds safe. It asks you only what it cannot decide |
| `accept-edits` | Edits to files of its own worktree. Every command that changes something asks  |
| `ask`          | Nothing that changes something                                                 |
| `bypass`       | Everything, with no check at all. It needs your word at each start: see below  |

Under `ask` and `accept-edits`, a call that the repository's Claude Code settings allow still runs
without asking. Whatever the setting, an agent's own questions reach you. The bar along the bottom
shows the setting in force.

`bypass` holds for every repository, and an agent runs as you and can write to the settings file.
So with `bypass` in it, T-Flow refuses to start, and says why. If you mean it, say so yourself at
each start: tell Claude, or run `t-flow start --allow-bypass`.

A request for permission shows the whole call: the command as it is written, or the file with the
text that would go into it. **Allow once** allows that call and no other.

### Heavy commands

Agents cost the machine little. The builds and test suites they run fill it. Name those under
`heavy`, and only `limit` of them run at once, over all agents and one at a time for each. The
others wait for their turn.

- A command is the name of a program and any first arguments: `npm test` covers
  `npm test -- --watch`, and `npm` alone covers all that npm does.
- It is recognized however an agent starts it: straight, in the background or from a script. Only
  a program called by its path is not.
- A turn lasts until the command ends. Do not name one that starts a server and stays up.

The bar along the bottom shows how many run and wait, as `heavy 2/2 · 1 waiting`.

## Where it keeps things

| Path                | What it holds                                                                 |
| ------------------- | ----------------------------------------------------------------------------- |
| `~/.t-flow/`        | All that is yours, closed to other users: `flows.yaml`, `settings.yaml`, the board as a SQLite database with every transcript, the attached files, the key |
| `.t-flow/worktrees` | In a repository, the agents' worktrees, kept out of git by `.t-flow/.gitignore`. Your settings can name another folder |
| `.git/t-flow/mark`  | In a repository you trust, the mark T-Flow knows the trusted copy by          |

- **To back up everything**, stop T-Flow and copy `~/.t-flow`. Nothing of the board is in a
  repository, so you can delete one and keep its history.
- **To keep the folder somewhere else**, set `T_FLOW_HOME` to its whole path where you start
  T-Flow. It cannot be inside a repository that you open in T-Flow.
- **No repository brings flows or settings.** T-Flow does not read a `.t-flow/flows.yaml` or
  `.t-flow/settings.yaml` in a repository, since somebody else may have written it. To use a flow
  somebody shares with you, read it and copy it into your own file.
- **No symbolic links.** T-Flow does not open a repository where `.t-flow` or `.git/t-flow` is a
  symbolic link, or a file or folder that T-Flow writes in one of them is: a link could lead
  anywhere on the machine.

### The key

T-Flow runs commands and takes your word at every gate, so it answers only a browser that has its
key. The browser that T-Flow opens gets it, and keeps it. In another browser, or when a page says
that it has no key, ask Claude for the address with the key, which `t-flow status` prints:
`http://localhost:4317/?key=…`. Do not share that address: whoever opens it on this machine acts as
you.

- **No agent is given the key**, so none can approve its own work or allow its own command by a
  request to T-Flow.
- **It does not stop a program that runs as you** and goes looking: the key is in `~/.t-flow/key`,
  which anything you run can read, agents included. And a browser sends the cookies of `localhost`
  to every server there that you open, whatever its port, so one that is not yours could read it.
- **To get a new key**, and shut out every browser that has the old one: stop T-Flow, delete
  `~/.t-flow/key`, and start it.

## The command

The plugin runs `t-flow` for you. To run it yourself, call `bin/t-flow` of a checkout of this
repository. It works in any folder, and `start` in a git repository also puts that repository on
the board:

```
t-flow start [--port <number>] [--no-open]   start the server, and open the app
             [--allow-bypass]                let agents run with no permission checks,
                                             when the settings say bypass
t-flow status                                say where the server is, the address with its key,
                                             and which checks failed when it started
t-flow stop                                  stop the server
t-flow settings                              print your settings, with the defaults
```

The port is 4317, or a free one when that is taken. Where T-Flow runs already, `start` only puts
the repository on its board and opens it.

## Working on T-Flow

T-Flow is built test-first: the tests of a change are its first commit, and are approved before the
change is implemented. Every new test is a feature:
[how one is written](packages/testing/README.md). The design, the layout and the rules are in
[`.claude/CLAUDE.md`](.claude/CLAUDE.md).

```sh
npm install
npx playwright install chromium
npm run check                     # lint, typecheck, build, and the features
npm run features:live             # those with a real agent: a few cents
```

To try a checkout without installing the plugin, run `claude --plugin-dir .` in it, or
`node <checkout>/bin/t-flow start` in another repository. Either uses your own `~/.t-flow`: set
`T_FLOW_HOME` to another folder to keep what you try apart. A checkout does not rebuild by itself:
after a `git pull`, run `npm install` and `npm run build`.

## License

T-Flow is under the [MIT License](LICENSE). The fonts and icons it comes with keep their own
licenses, which stand beside them: Chakra Petch, IBM Plex Sans and JetBrains Mono are under the
[SIL Open Font License](packages/web/src/styles/fonts), and Lucide's icons under the
[ISC and MIT licenses](packages/web/src/styles/mockup/LICENSE-lucide.txt).
