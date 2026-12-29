# The first areas

Which scenario covers each test of these six files. Each row of a test's table counts as a test. A test
that several scenarios cover has a row for each. `npm run parity` checks that nothing here is missing or
misspelled.

## e2e/test/api/cycles.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| requesting changes at a gate > sends the work back to the stage its flow names, as the next cycle | server/developers/cycles/asking-for-changes | The work goes back to that stage, as the next cycle |
| requesting changes at a gate > tells the agent why, and the guidance of the step it is back on | server/agents/instructions/changes-requested | The agent is told the note, the gate it is from, and the step it is on again |
| requesting changes at a gate > starts the new cycle with every step still to do | server/developers/cycles/asking-for-changes | Every other step of the new cycle is still to do |
| requesting changes at a gate > remembers the gate it was sent back from, and where to | server/developers/cycles/asking-for-changes | The work says which gate sent it back, and where to |
| requesting changes at a gate > records the decision on the handoff that was judged | server/developers/cycles/asking-for-changes | The handoff that was judged carries the decision and its note |
| requesting changes at a gate > work that was never sent back says so | server/developers/cycles/asking-for-changes | Work that was never sent back says so |
| the note > is required: a request for changes without one is refused | server/developers/cycles/asking-for-changes | A request with no note is refused, and the gate stays open |
|  | server/developers/cycles/asking-for-changes | A request with a note of spaces is refused, and the gate stays open |
| the note > a refused request leaves the gate open | server/developers/cycles/asking-for-changes | A request with no note is refused, and the gate stays open |
| where the work returns to > a gate with a stage of its own returns there, not to the flow’s | server/developers/cycles/where-work-returns-to | From "Approve the security review" the work goes back to "Implement": the stage the gate names |
|  | server/developers/cycles/where-work-returns-to | From "Review the tests" the work goes back to "Design": the stage the flow names |
| where the work returns to > a gate may return to its own stage | server/developers/cycles/where-work-returns-to | From "Approve the threat model" the work goes back to "Threat model": the stage the gate is in |
| where the work returns to > the steps before the stage it returns to stay done | server/developers/cycles/where-work-returns-to | The steps before the stage that the work returns to stay done |
| where the work returns to > a step that never goes back refuses a request for changes | server/developers/cycles/asking-for-changes | The gate of a step that never goes back takes no request for changes |
| where the work returns to > changes can only be requested at an open gate | server/developers/cycles/asking-for-changes | Changes can be asked for only while a gate is open |
| going round more than once > each request for changes starts another cycle | server/developers/cycles/going-round-again | Each request for changes starts another cycle |
| going round more than once > work that goes round can still finish | server/developers/cycles/going-round-again | Work that was sent back can still be finished |
| the history of a piece of work > lists its cycles, newest first, and marks the current one | server/developers/cycles/history | Each cycle is listed, the newest first, and the current one is marked |
| the history of a piece of work > a cycle tells what happened in it, newest first, from the adding of the work | server/developers/cycles/history | A cycle tells what happened in it, from the newest back to the adding of the work |
| the history of a piece of work > the current cycle ends with what is happening now | server/developers/cycles/history | The current cycle ends with what happens now |
| the history of a piece of work > each decision points at the handoff that was judged | server/developers/cycles/history | A decision leads to the handoff that was judged |
| the history of a piece of work > completing a step of the human’s own is told as marking it done | server/developers/cycles/history | A step of the human's own is told as marked done |
| the handoffs of every cycle > can all still be read, newest first | server/developers/cycles/going-round-again | The handoffs of every cycle can still be read, the newest first |
| the handoffs of every cycle > the open gate shows the handoff of the current cycle | server/developers/cycles/going-round-again | The open gate shows the handoff of the current cycle |

## e2e/test/ui/pause-all.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the Pause button of a row > shows without pointing at the row, for each agent at work | web/developers/board/pausing-one | The button shows without pointing at the row |
| the Pause button of a row > pauses that agent, and no other | web/developers/board/pausing-one | It pauses that agent, and no other |
| the Pause button of a row > stands beside Answer on the row of an agent that asks | web/developers/board/pausing-one | The button stands beside Answer |
|  | web/developers/board/pausing-one | Once paused, its work waits for the human no longer |
| the Pause button of a row > is on no row whose agent is not at work: a gate, a failure | web/developers/board/pausing-one | No row has it whose agent is not at work |
| the Pause button of a row > in the queue > holds the work back, beside Start now | web/developers/board/pausing-one | The button stands beside Start now |
|  | web/developers/board/pausing-one | Once pressed, the work is paused |
| Pause all > pauses every agent in one press, and gives way to Resume all | web/developers/board/pausing-all | Those at work and those that ask are paused, and "Resume all" takes its place |
| Pause all > is in the top bar, so it is there on every view | web/developers/board/pausing-all | On the Flows view |
|  | web/developers/board/pausing-all | On the page of a piece of work, where it pauses that work too |
| Pause all > says what it will do before it is pressed | web/developers/board/pausing-all | It says before it is pressed what it will do, to those that ask as well |
| Pause all > is not there while no agent has anything to do | web/developers/board/pausing-all | It is not there while no agent has anything to do |
| Resume all > sets every paused agent going again | web/developers/board/pausing-all | Every agent goes on, and "Pause all" is back |
| Resume all > stands beside Pause all while some are paused and some are not | web/developers/board/pausing-all | Both buttons are there while some agents are paused and some are not |
| at the narrowest width the app is made for > both buttons fit in the top bar | web/developers/board/pausing-all | Both fit in the top bar at the narrowest width that the app is made for |

## packages/server/test/workspace/branch-name.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the branch of a piece of work > is named for its title, in lower case and hyphens | server/developers/adding-work/branch-names | "Bump Node to 22 & fix the Docker build!" gets the branch tf/bump-node-to-22-fix-the-docker-build |
| the branch of a piece of work > is named for the link that work came from: #412 | server/developers/adding-work/branch-names | "#412" gets the branch tf/412 |
| the branch of a piece of work > is named for the link that work came from: PR #441 | server/developers/adding-work/branch-names | "PR #441" gets the branch tf/pr-441 |
| the branch of a piece of work > is named for the link that work came from: PAY-123 | server/developers/adding-work/branch-names | "PAY-123" gets the branch tf/pay-123 |
| the branch of a piece of work > is named for the link that work came from: linear.app/acme/issue/ENG-42 | server/developers/adding-work/branch-names | "linear.app/acme/issue/ENG-42" gets the branch tf/linear-app-acme-issue-eng-42 |
| the branch of a piece of work > is cut at a whole word once it would pass 60 characters | server/developers/adding-work/branch-names | The name has at most 60 characters, and a longer one ends at a word |
|  | server/developers/adding-work/branch-names | The name has at most 60 characters, and one of just 60 stays whole |
| the branch of a piece of work > takes a number after it when the name is taken, and still fits | server/developers/adding-work/branch-names | A name that others have already gets a number after it: after one other |
|  | server/developers/adding-work/branch-names | A name that others have already gets a number after it: after eleven others |
|  | server/developers/adding-work/branch-names | A name that others have already gets a number after it: a word goes where it has no room |
| the branch of a piece of work > has a name even when the title has no letter or digit in it | server/developers/adding-work/branch-names | "???" gets the branch tf/work |

## packages/web/test/stores/works/bands.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the bands of the board > Needs you holds what waits on the human, the oldest wait first | web/developers/board/sections | "Needs you" holds what waits on the human, the longest wait first |
| the bands of the board > In flight keeps the order the work was added in, whatever each agent is doing | web/developers/board/sections | "In flight" keeps the order in which work was added, whatever each agent is doing |
| the bands of the board > work moves from one band to the other only when the turn changes hands | web/developers/board/sections | Work changes its section when the turn changes hands |
| the bands of the board > finished work is Done today when it ended today, and earlier otherwise | web/developers/board/sections | Finished work is under "Done today" when it ended today, and with the earlier work if not |

## packages/server/test/agents/claude/worktree-bounds.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a file of the work’s own > is one that exists in the worktree | server/agents/permissions/files-of-the-work | The work's own: a file that is there |
| a file of the work’s own > is one still to be written, in a folder still to be made | server/agents/permissions/files-of-the-work | The work's own: a file in a folder still to be made |
| not the work’s own > a file outside the worktree | server/agents/permissions/files-of-the-work | Not the work's own: a file outside of the worktree |
| not the work’s own > a path that climbs out of the worktree | server/agents/permissions/files-of-the-work | Not the work's own: a path that climbs out of it |
| not the work’s own > a file reached through a link that leads out of the worktree | server/agents/permissions/files-of-the-work | Through a link that leads out of the worktree: a file that is there |
|  | server/agents/permissions/files-of-the-work | Through a link that leads out of the worktree: a file still to be written |
| not the work’s own > a file reached through a link that stays inside the worktree is the work’s | server/agents/permissions/files-of-the-work | A file through a link that stays inside the worktree is the work's own |
| not the work’s own > git’s own files and Claude Code’s settings, even through a link | server/agents/permissions/files-of-the-work | Not the work's own: a file of git's own |
|  | server/agents/permissions/files-of-the-work | A file of git's own is not the work's own through a link either |
|  | server/agents/permissions/files-of-the-work | Not the work's own: the settings of Claude Code |
| not the work’s own > the worktree itself, and a path that is not whole | server/agents/permissions/files-of-the-work | Not the work's own: the worktree itself |
|  | server/agents/permissions/files-of-the-work | Not the work's own: a path that is not whole |

## packages/server/test/server/home-lock.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the lock of a home folder > is had by one server, whoever else asks, and by the next once that one lets go | server/maintainers/starting/home-lock | While a server has the lock, no other gets it |
|  | server/maintainers/starting/home-lock | Once that server lets go, the next one gets it |
| the lock of a home folder > ends with its server, however that ends | server/maintainers/starting/home-lock | The lock ends with its server, however that ends |
|  | server/maintainers/starting/home-lock | A program that has the lock keeps it from others |
| the lock of a home folder > is had by one of many that ask in the same instant | server/maintainers/starting/home-lock | Of six that ask in the same instant, one gets it |
