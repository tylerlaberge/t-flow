# Features

A feature says what T-Flow does, in Given, When and Then, for a person to read and approve. The steps
are the code behind the words. **Every new test is a feature**, of every kind: through the browser,
through the API, or of one class alone.

This package holds what the features share: the harness that runs T-Flow for a scenario, the world, the
steps that more than one package uses, and the settings of the runner, which is
[QuickPickle](https://github.com/dnotes/quickpickle) on Vitest. The features themselves are in the
package that they are about.

## Where a feature lives

In `packages/<package>/__features__/<whom>/<subject>/<feature>.feature`. `<whom>` is whom it is about. Ask
in this order:

1. Would the developer notice it while using T-Flow, in the app, the command, the API, or their flows and
   settings? Then it is in `developers/`.
2. If not: is an agent told it, allowed it or refused it? Then it is in `agents/`.
3. If neither: it is a rule that only who changes T-Flow's code meets. It is in `maintainers/`.

One about both of the first two is in `developers/`. The kind of test decides nothing: how a branch is
named is one class, and the developer sees that branch. `<subject>` is a word of the README's, such as
`cycles`, `queue` or `trust`. A feature through the browser is in `packages/web`, one through the API in
`packages/server`.

## Running them

```sh
npm run build                                  # first: they run the built server and the built app
npm run features                               # all of them; npm run check runs them too
npm run features -w @t-flow/server -- cycles   # those with "cycles" in their path; or -w @t-flow/web
```

`npm test` runs the unit tests from before the features, and `npm run e2e` the end-to-end ones.

**A feature called `….live.feature` runs a real Claude agent.** It proves what a puppet cannot: that Claude
understands what it is told, and that its tools reach T-Flow. It takes minutes and spends some of the plan of
whoever is signed in on the machine, so nothing runs it but this:

```sh
npm run e2e:live                                    # with the live tests from before the features
npm run features:live -w @t-flow/server -- model    # those features alone, with "model" in their path
```

They are in `packages/server/__features__/agents/real-agent`. Their flows are `fixtures/flows/live.yaml`, which
ask for something small and exact, and `T_FLOW_LIVE_MODEL` names another model than the cheap one.

## Writing a feature

```gherkin
Feature: The human asks for changes at a gate

  At a gate the human may ask for changes in place of approving.

  Rule: A request that cannot be met is refused, and changes nothing

    Scenario Outline: A request with <note> is refused, and the gate stays open
      Given work that waits at the gate "Approve the plan"
      When the human asks for changes with <note>
      Then the request is refused with status 400 and the code "note_required"
      And the work still waits at the gate "Approve the plan", in cycle 1

      Examples:
        | note             |
        | no note          |
        | a note of spaces |
```

- **It is readable without its steps.** Whoever approves it reads the words alone. No class, function,
  selector or file of the tests is in them. Where a feature needs something known, such as what its flow
  is like, it says so under its name.
- **Its words are those of the README:** the human, the agent, work, a flow, a stage, a step, a gate, a
  handoff, a cycle, the board. "The human" is whoever uses T-Flow.
- **A scenario's name is a sentence about behavior,** and says what is true in the end: "The work goes back
  to that stage, as the next cycle". One behavior each.
- **Given is what is true already, When is the one thing that happens, Then is what can be seen after it.**
  A Given says a state and not how one gets there: "work that waits at the gate …".
- **The main path comes first,** then its variations, then what is refused. A `Rule` groups the scenarios
  that prove one rule.
- **It says the values that matter,** the text, the status, the limit, and leaves out those that do not.
- **A table of cases is a `Scenario Outline`,** with what differs in its name. Vitest cuts a value there
  after 40 characters, so a long one gets a short column that tells it: `<what>`, `<why>`.
- **A `Background` holds only what every scenario of the file needs** and its reader has to know.

## Writing a step

Steps are in `packages/<package>/__features__/steps/<subject>/<name>.steps.ts`. One that both packages use
is in `src/features/steps/<subject>.steps.ts` here, and beside it the others that say the same of another
case, whoever uses them. They are found there by themselves.

- **A step checks everything its words say, and its words say everything it checks.** This is the one rule
  that nothing but a reader enforces. A step that checks less than it says has the human approve what is
  not so.
- **Look for a step before writing one.** Its words are its name, whichever of Given, When and Then it was
  written for: two that match the same words fail every scenario that uses them.
- **A Given makes sure of what it says.** A scenario that starts from something else proves nothing.
- **What one subject keeps between its steps is a class,** and `world.its(TheClass)` is the one of this
  scenario. It is made with the world when first asked for.
- **What it starts, it closes:** `world.closing.add(() => server.stop())`, right after the start. That runs
  however the scenario ends, a step that ran out of time included. What such a step starts later is closed at
  once, and the step ends there.
- **No sleep, and no `if` that lets a case go by.** Wait for the thing itself, with `expect.poll` or with
  Playwright's `expect`, which waits by itself. A page is asked with Playwright's, all else with Vitest's.
- **How it is done is in the harness,** in methods named for what a user does. A step calls them.

What the world has:

| | |
|---|---|
| `world.startsWith({ agentLimit: 1 })` | what T-Flow is started with, in a step before one that needs it: the options of `TempProject` and of `TFlowServer` |
| `await world.repository()` | the repository with nothing started in it: `project`, `cli`, `server`. For a feature about the start itself |
| `await world.tFlow()` | T-Flow, started there: those, and `api`, `agents`, `works`, `flowWriter` |
| `await world.app()` | the app in a browser of its own, with its page objects. `world.opensIn({ width, height })` before it |
| `world.work` | the work that was spoken of: `id` is "the work", `called(title)` one by its title |
| `world.request` | the last thing asked of the API. `send` it in a When: a refusal that no step asks about fails the scenario |
| `world.its(Ledger).onTheBoard()` | a second repository on the same board, trusted: `project`, `cli`, `api`, `works` |
| `world.its(Elsewhere).startIn(place)` | T-Flow, started from another place |
| `world.closing`, `world.its(…)` | see above |

T-Flow and the browser start when a step first asks for them, so the feature of one class starts neither.

## How the harness works

Every scenario gets a git repository of its own in a temporary folder, and runs T-Flow in it as a
developer would. Nothing is shared between two of them but the browser's process.

- **The developer's home is the scenario's own.** `T_FLOW_HOME` names a `.t-flow` folder in its temporary
  folder (`project.home`) for every command. `TempProject` refuses to run one that would use any other, so
  nothing reads or writes the `~/.t-flow` of whoever runs the features. A step that runs a program itself
  gives it `project.environment`.
- **There can be several repositories.** `project.another('ledger')` makes a second one, and `api.in(id)`
  asks about it. A repository's remote is a bare one in the temporary folder: `push()`,
  `deleteLocalCopy()`, `cloneFromRemote()`.
- **Boards of earlier versions are recorded.** `fixtures/boards` holds two that the last version to keep a
  board in each repository really kept, with what its API answered of them. `RecordedBoard` leaves one
  behind in a repository.
- **The version before is there itself**, to upgrade from: `installEarlierVersionIn` unpacks
  `fixtures/earlier-version.tgz`, its server and its contract as `npm run build` made them at commit
  `e3a1cb0`, without types and source maps. What it depends on it takes from this repository's
  `node_modules`.
- **Agents are puppets.** The developer's settings say `agents.runtime: puppet`, and the server is started
  with `T_FLOW_PUPPET=1` in its environment: without it, T-Flow refuses to start. An agent then does
  nothing by itself. A step says what it does (`agent.says(...)`, `agent.handsOver(...)`,
  `agent.asks(...)`) and reads back what T-Flow told it (`agent.told()`). The same server code runs Claude
  when the runtime is `claude`.
- **So is Claude as the writer of flows.** A request for a flow waits until a step says what Claude wrote
  (`PuppetFlowWriter.writes(...)`, with the flows of `src/flow/written-flows.ts`), and a step reads back
  what Claude was asked (`asked()`).
- **Every caller shows the key.** The server prints it as it starts. `ApiClient.fetch` sends it with each
  request, and `world.app()` gives it to the browser.
- **The repository is trusted.** The harness says so as soon as a server listens, as a human would in the
  app. `world.startsWith({ trusts: false })` leaves the question open. A server that is started elsewhere
  trusts nothing.
- **The flows are `fixtures/flows/owner.yaml`**: a five-stage flow, a three-stage one and a seven-stage
  one, shaped differently on purpose.
- **A page that needs what its own Content-Security-Policy forbids fails its scenario.**

The server and the app use this package and do not name it as a dependency. If they did, the first run of
the plugin would install Playwright and QuickPickle for whoever uses T-Flow.

## The tests from before the features

They stay beside the features until they are deleted, all at once. Until then `parity/` has a table for
each area: which scenario covers each of them. `npm run parity` fails when a table names a test or a
scenario that is not there, and when a test is in no table. A test that no scenario covers is in the table
with the reason: `| the test's name |  | Not covered: the reason |`. A file of which that is so of every test
is in `parity/files-with-no-scenario.md`.

A test's file may lead here: `e2e/testers` and the `test/fakes` of a package hold one line for each file
that the old tests import and that is here or in `__features__/fakes` now.
