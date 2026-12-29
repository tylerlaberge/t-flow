# The end-to-end tests from before the features

**Nothing new goes here.** Every new test is a [feature](../packages/testing/README.md), and this folder
goes once the features cover all that is in it.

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
| `test/api/add-work.e2e.ts` | Adding work, with a branch and a worktree |
| `test/api/links.e2e.ts` | The links T-Flow knows, work that starts from one, its title, and what an agent links |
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

Every test gets a git repository of its own in a temporary folder, and starts a T-Flow server in it, as a
developer would. The harness that does it is in `packages/testing`, whose README says
[how it works](../packages/testing/README.md#how-the-harness-works): the features use it too. `testers/`
holds a line for each of its files that a test names, and `testers/fixtures.ts`, which gives it to a test
by name: `works` adds work, `ledger` is a second repository, `flowWriter` is Claude as the writer of flows.
A test of the question whether to trust sets `trusted: false`.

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
