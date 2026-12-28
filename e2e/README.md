# The end-to-end tests

These tests say what T-Flow does. They were written before T-Flow was, and each one drives the
real thing from the outside: the `t-flow` command, its HTTP API, and the app in a browser.

## Reading them

Read the test names first: each is a sentence about behavior, grouped under a heading that
finishes it. The comment at the top of a file says what part of T-Flow it describes.

The API tests are the specification of how T-Flow works. Read them in this order:

| File | What it describes |
|---|---|
| `test/api/startup.e2e.ts` | Starting, stopping and finding the server of a repository |
| `test/api/trust.e2e.ts` | Whether the human trusts the repository: what it brings, and that nothing runs before they say so |
| `test/api/key.e2e.ts` | The key every caller shows: who has it, how a browser gets it, and that an agent does not |
| `test/api/opening.e2e.ts` | The address that start opens in the browser, and what status says of failed checks |
| `test/api/state-folder.e2e.ts` | Where T-Flow keeps what it knows, and why nothing in the checkout is read as that |
| `test/api/settings-from-others.e2e.ts` | What the settings file of a repository cannot put in force alone: no permission checks, and puppets |
| `test/api/flows.e2e.ts` | The flows file: stages, steps, who does each, what makes a file invalid, and a repository with no flows yet |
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
| `test/api/heavy-commands.e2e.ts` | The commands of which only so many run at once, and how the others wait |
| `test/api/restart.e2e.ts` | What survives a crash, and how each agent picks up again |
| `test/api/attachments.e2e.ts` | Files of the human's and of the agent's |
| `test/api/events.e2e.ts` | The stream that keeps the app live |
| `test/api/usage.e2e.ts` | What is used of the Claude plan's limits, and how full an agent's context is |
| `test/api/project.e2e.ts` | The repository, its settings and the checks at start-up |
| `test/api/response-headers.e2e.ts` | What every answer tells the browser may be done with it |

The UI tests say what the developer sees and does, in the words of the approved design
(`design/mockup`). Start with `board`, `timeline` and `gates`. `no-flows` and `add-flow` are the
two the design does not show: a repository before its first flow, and the form that adds one. Each
UI test also fails when the app needs something that its own Content-Security-Policy forbids.

`test/live` runs a real Claude agent. It is small, slow, and off unless asked for.

## How they work

Every test gets a git repository of its own in a temporary folder, and starts a T-Flow server
in it, as a developer would. Nothing is shared between tests.

- **Agents are puppets.** The tests set `agents.runtime: puppet` in the repository's settings, and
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
  the app. A test of the question sets `trusted: false`.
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
