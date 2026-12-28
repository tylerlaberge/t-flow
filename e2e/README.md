# The end-to-end tests

These tests say what T-Flow does. They were written before T-Flow was, and each one drives the
real thing from the outside: the `t-flow` command, its HTTP API, and the app in a browser.

## Reading them

Read the test names first: each is a sentence about behavior, grouped under a heading that
finishes it. The comment at the top of a file says what part of T-Flow it describes.

The API tests are the specification of how T-Flow works. Read them in this order:

| File | What it describes |
|---|---|
| `test/api/startup.e2e.ts` | Starting, stopping and finding the one server, from whichever folder it is typed in |
| `test/api/home-folder.e2e.ts` | Your flows and settings in `~/.t-flow`, where that folder is, and why a repository's are not read |
| `test/api/one-board.e2e.ts` | One board for every directory: opened from another repository or from none, and what all agents share |
| `test/api/trust.e2e.ts` | Whether the human trusts a repository: what it brings, that nothing runs in it before they say so, and that the others go on |
| `test/api/key.e2e.ts` | The key every caller shows: who has it, how a browser gets it, and that an agent does not |
| `test/api/opening.e2e.ts` | The address that start opens in the browser, and what status says of failed checks |
| `test/api/state-folder.e2e.ts` | Where T-Flow keeps what it knows, and why nothing in the checkout is read as that |
| `test/api/upgrade.e2e.ts` | How the boards of earlier versions, one in each repository, become part of the one board |
| `test/api/first-upgrade.e2e.ts` | The first time after the version before, with that version itself: it runs, is stopped, and all goes on |
| `test/api/upgrade-flows.e2e.ts` | The flows of a second repository after the upgrade: they name it, and are offered there alone |
| `test/api/limit-over-repositories.e2e.ts` | The limit on agents, when boards come together, a repository comes back, or one is trusted later |
| `test/api/not-there.e2e.ts` | Repositories whose folder is not there: their work can be read, and the rest goes on |
| `test/api/come-back.e2e.ts` | Repositories that were cloned again, moved or renamed: which one is it, and how its work goes on |
| `test/api/worktree-anew.e2e.ts` | Work whose worktree was deleted: what its agent hears once it has another, and that no other work is harmed |
| `test/api/settings-from-others.e2e.ts` | What the settings file cannot put in force alone: no permission checks, and puppets |
| `test/api/flows.e2e.ts` | The flows file: stages, steps, who does each, what makes a file invalid, and having no flows yet |
| `test/api/flow-repositories.e2e.ts` | Flows that are for some repositories alone: where they can be followed, and what is the default there |
| `test/api/flow-repositories-later.e2e.ts` | Work goes on with its flow when that is for another repository from then on |
| `test/api/add-flow.e2e.ts` | Adding a flow by describing it: Claude writes it, the human looks, and only then is it in the file |
| `test/api/add-work.e2e.ts` | Adding work, in words or from a GitHub issue, with a branch and a worktree |
| `test/api/models.e2e.ts` | Which model an agent runs with: picked for the work, named by its flow or the settings |
| `test/api/stages.e2e.ts` | Moving through a flow: handoffs, gates, approving, finishing |
| `test/api/cycles.e2e.ts` | Requesting changes: going back, cycles, history |
| `test/api/session.e2e.ts` | The transcript of an agent's work |
| `test/api/messages.e2e.ts` | Messaging an agent: read at once, queued, taken back |
| `test/api/questions.e2e.ts` | An agent's questions, permissions, and stopping for a reply |
| `test/api/control.e2e.ts` | Pause and resume, one agent or all of them, interrupt, failure and retry, removing work |
| `test/api/queue.e2e.ts` | The limit on running agents, and the queue behind it |
| `test/api/places.e2e.ts` | Answers to work that does not run, and places that come free because a repository went away |
| `test/api/heavy-commands.e2e.ts` | The commands of which only so many run at once, and how the others wait |
| `test/api/restart.e2e.ts` | What survives a crash, and how each agent picks up again |
| `test/api/attachments.e2e.ts` | Files of the human's and of the agent's |
| `test/api/events.e2e.ts` | The stream that keeps the app live |
| `test/api/usage.e2e.ts` | What is used of the Claude plan's limits, and how full an agent's context is |
| `test/api/project.e2e.ts` | The repository T-Flow was opened in, the settings and the checks at start-up |
| `test/api/response-headers.e2e.ts` | What every answer tells the browser may be done with it |

The UI tests say what the developer sees and does, in the words of the approved design
(`design/mockup`). Start with `board`, `timeline` and `gates`. `no-flows` and `add-flow` are two the
design does not show: the app before the first flow, and the form that adds one. `repositories` and
`come-back` are two more: the board with the work of several repositories, and the question about one
that may be yours, come back. `flow-repositories` shows flows that are for some repositories alone.
`first-seconds` holds back one answer of the server's at a time, and says
what is off until it is there. Each UI test also fails when the app needs something that its own
Content-Security-Policy forbids.

`test/live` runs a real Claude agent. It is small, slow, and off unless asked for.

## How they work

Every test gets a git repository of its own in a temporary folder, and starts a T-Flow server
in it, as a developer would. Nothing is shared between tests.

- **The developer's home is the test's own.** `T_FLOW_HOME` names a `.t-flow` folder in the test's
  temporary folder (`project.home`) for every command. `TempProject` refuses to run one that would
  use any other, so no test reads or writes the `~/.t-flow` of whoever runs the tests.
- **There can be several repositories.** `works` adds work to the one T-Flow was started in.
  `ledger` is a second one on the same board, `api.in('ledger')` asks about it, and
  `others.startIn(...)` starts T-Flow from any other place. A repository's remote is a bare one in
  the test's folder: `push()`, `deleteLocalCopy()`, `cloneFromRemote()`.
- **Boards of earlier versions are recorded.** `fixtures/boards` holds two that the last version to
  keep a board in each repository really kept, with what its API answered of them. `RecordedBoard`
  leaves one behind in a repository.
- **The version before is there itself**, for the one test that upgrades from it: `earlier` is a server of
  it, started in the project, for a developer who has no `~/.t-flow` yet. `fixtures/earlier-version.tgz` is
  its server and its contract as `npm run build` made them at commit `e3a1cb0`, without types and source
  maps. What it depends on it takes from this repository's `node_modules`.
- **Agents are puppets.** The tests set `agents.runtime: puppet` in the developer's settings, and
  start the server with `T_FLOW_PUPPET=1` in its environment: without it, T-Flow refuses to start.
  An agent then does nothing by itself: the test says what it does (`agent.says(...)`,
  `agent.handsOver(...)`, `agent.asks(...)`), and reads back what T-Flow told it
  (`agent.told()`). The same server code runs Claude when the runtime is `claude`.
- **So is Claude as the writer of flows.** A request for a flow waits until the test says what
  Claude wrote (`flowWriter.writes(...)`, with the flows of `testers/flow/written-flows.ts`), and
  the test reads back what Claude was asked (`flowWriter.asked()`).
- **Every caller shows the key.** The server prints it as it starts. `ApiClient.fetch` sends it with
  each request, and the `app` fixture gives it to the browser. A test of who has no key makes an
  `ApiClient` without a cookie, or has the app `loseKey()`.
- **The repository is trusted.** The harness says so as soon as a server listens, as a human would in
  the app. A test of the question sets `trusted: false`. A server of `others` trusts nothing.
- **GitHub is a stand-in.** A fake `gh` is first on the server's path and serves
  `fixtures/issues.json`, so T-Flow's own code for reading issues is what runs.
- **The flows are `fixtures/flows/owner.yaml`**: a five-stage flow, a three-stage one and a
  seven-stage one, shaped differently on purpose.

`testers/` holds everything a test needs that is not the test: the project, the server, the API
client, the puppet agents, and a page object for each view of the app. `testers/fixtures.ts`
gives them to a test by name.

## Running them

```sh
npm run build                 # the UI tests open the built app
npx playwright install chromium

npm run e2e                   # api and ui
npm run e2e:api
npm run e2e:ui
npm run e2e -- test/api/cycles.e2e.ts
npm run e2e:live              # a real agent: a few cents, a few minutes
```
