# T-Flow

Run several [Claude Code](https://claude.com/claude-code) agents at once, each taking one piece of
work through the stages you configure, and stopping at every gate until you say go.

T-Flow is a local app: a small server and a page in your browser. Each piece of work is a row with
a timeline of its stages. A step is done by the **Agent** or by **You**: the agent writes a plan
and you approve it, the agent writes the tests and you review them, and so on to the merge. You can
open any row to watch its agent work, as in a Claude Code session, and talk to it.

The stages, the gates and what the agent is told at each step are configuration, not code.

> **Status: being built.** This is T-Flow 1000, the first version. The approved design is in
> [`design/mockup`](design/mockup/index.html): open `index.html` in a browser.

## What is here

| Path          | What it holds                                                                              |
| ------------- | ------------------------------------------------------------------------------------------ |
| `design/`     | The approved design: a clickable mockup, and the tools that screenshot it                  |
| `skills/tdd/` | A Claude Code skill for building a change test-first, used by the default flow's TDD stage |
| `e2e/`        | The end-to-end tests of the server's API and of the app, which say what T-Flow does        |

## Working on it

T-Flow is built test-first: the tests of a change are its first commit, and are read and approved
before the change is implemented.

```sh
npm install
npm run check     # lint, typecheck, build, unit tests, end-to-end tests
```
