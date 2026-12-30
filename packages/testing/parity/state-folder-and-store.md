# The state folder and the store

Which scenario covers each test of these files. A test that several scenarios cover has a row for each.

Issue #27 takes away what T-Flow does for its earlier versions. The tests that are about that alone get no
scenario: here they say so, and the files that hold nothing else are in `files-with-no-scenario.md`. The two
tests of the ignore file also have git ignore the `state/` of such a version. That goes with #27 too, and no
scenario has it.

## packages/server/test/board/large-board.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a board far larger than any that a person fills > is listed and read in a moment, so that nobody waits for it | server/maintainers/store/a-large-board | Ten thousand pieces of work, with a hundred thousand files, are listed and read in less than five seconds |

## packages/server/test/board/work-kept-before.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work an earlier version of T-Flow kept > is still on the board, with no model asked for and none known to run | server/developers/board/work-kept-before | No model was asked for, and none is known to run |
| work an earlier version of T-Flow kept > has a context that is not known, until its agent says how full it is | server/developers/board/work-kept-before | How full the context of its agent is comes to be known when the agent says it |
| work an earlier version of T-Flow kept > and queued with an issue its agent was not told yet, is known to hold outside text | server/agents/instructions/kept-by-an-earlier-version | The words of an issue that its agent has not heard are |
|  | server/agents/instructions/kept-by-an-earlier-version | What an agent hears that has begun on the issue is T-Flow's own |
|  | server/agents/instructions/kept-by-an-earlier-version | So is what an agent hears of work that the human described |
| work an earlier version of T-Flow kept > from an issue, with a pull request, has both as its links, and takes a link | server/developers/board/work-kept-before | Both are, and its flow takes a link |
| work an earlier version of T-Flow kept > has no link where the one it had is no web address, and is read all the same | server/developers/board/work-kept-before | Where they have an address that is none of a page, the work has no links, and is on the board all the same |
| work an earlier version of T-Flow kept > has no link where the one it had is not there, and is read all the same | server/developers/board/work-kept-before | Where they have no address, the work has no links, and is on the board all the same |
| work an earlier version of T-Flow kept > has no link where the one it had has a space in it, and is read all the same | server/developers/board/work-kept-before | Where they have an address with a space in it, the work has no links, and is on the board all the same |
| work an earlier version of T-Flow kept > has no link where the one it had has a number that is none, and is read all the same | server/developers/board/work-kept-before | Where they have a number that is none, the work has no links, and is on the board all the same |
| work an earlier version of T-Flow kept > has the plain link to a pull request that it had a page of | server/developers/board/work-kept-before | The link to one page of a pull request is one to the pull request |
| work an earlier version of T-Flow kept > says of a link to elsewhere that it is a page, whatever it was called | server/developers/board/work-kept-before | One that leads elsewhere is a page, whatever it was called |
| work an earlier version of T-Flow kept > from words has no link but its pull request | server/developers/board/work-kept-before | Work that was described has its pull request alone |
|  | server/developers/board/work-kept-before | Work that was described and has none has no links |
| work an earlier version of T-Flow kept > is held up by no limit of the plan | server/developers/board/work-kept-before | No limit of the plan holds it up |

## packages/server/test/board/work.repository.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what queued work will tell its agent > is read back as it was kept, and whether it holds outside text | server/maintainers/store/what-is-read-back | What work in the queue will tell its agent |
|  | server/maintainers/store/what-is-read-back | Words from outside are still marked as such |
| what queued work will tell its agent > is nothing once the agent was told | server/maintainers/store/what-is-read-back | Once its agent was told, nothing is left |
| an open permission > is read back with the whole call, and what the runtime knows it by | server/maintainers/store/what-is-read-back | A permission has the whole call, and what the agent's runtime knows it by |

## packages/server/test/store/database.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a change that cannot be saved > says why, when the disk is full, and leaves everything as it was | server/maintainers/store/changes-that-cannot-be-saved | On a full disk the change fails, and says why |
|  | server/maintainers/store/changes-that-cannot-be-saved | Once there is room again, T-Flow goes on with it |

## packages/server/test/workspace/git.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| git is never started in the folder of a repository: it is told to go there | server/maintainers/system/how-git-is-run | It begins in "/", and is told where to go |
| git may fetch nothing, unless it is asked to be one that fetches | server/maintainers/system/how-git-is-run | Not when it is asked something |
|  | server/maintainers/system/how-git-is-run | Not when it changes something |
|  | server/maintainers/system/how-git-is-run | It may when it makes a worktree, which may need what a partial clone lacks |

## e2e/test/api/state-folder.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what T-Flow knows > is kept in your home folder, and nothing of it in the repository but a mark | server/developers/state-folder/what-is-kept-where | The board is in the home folder, and nothing of it is in the repository |
| what T-Flow knows > outlives the repository: with every copy of it gone, the work is there to be read | server/developers/state-folder/what-is-kept-where | The work outlives the repository |
| what T-Flow knows > is for the developer alone: transcripts, attached files, all of it | server/developers/state-folder/what-is-kept-where | Nobody but the human may use any of it |
| a repository with two checkouts > has one server: a command in either finds it | server/developers/state-folder/one-board-for-every-checkout | "t-flow status" does |
|  | server/developers/state-folder/one-board-for-every-checkout | "t-flow start --no-open" does |
|  | server/developers/state-folder/one-board-for-every-checkout | "t-flow stop" stops it |
| a repository with two checkouts > has one board: work added from one is there when T-Flow starts in the other | server/developers/state-folder/one-board-for-every-checkout | Work that was added in one is there when T-Flow is started in the other |
| a copy of the whole repository, made while T-Flow runs in it > is another repository on the same board: it has none of the work, and work of its own | server/developers/state-folder/one-board-for-every-checkout | It has none of the work, and gets work of its own |
| a clone of a repository that committed its state > is refused: no server starts, nothing is written, and no agent takes up the work in it |  | Not covered: what it tests goes with #27 |
| a clone of a repository that committed its state > starts with an empty board once the state is removed as told |  | Not covered: what it tests goes with #27 |
| state that an earlier version of T-Flow kept in the checkout > is refused, with how to move it and how to delete it |  | Not covered: what it tests goes with #27 |
| state that an earlier version of T-Flow kept in the checkout > is the board it was, once it is moved as told |  | Not covered: what it tests goes with #27 |
| state that an earlier version of T-Flow kept in the checkout > is for the developer alone once it is moved, though it was open to others |  | Not covered: what it tests goes with #27 |
| state that an earlier version of T-Flow kept in the checkout > is gone for good once it is deleted as told, and T-Flow starts afresh |  | Not covered: what it tests goes with #27 |
| a checkout that holds state, when your home folder has the board of that repository > is started from your home folder, and says that the other is not read |  | Not covered: what it tests goes with #27 |
| a link where T-Flow would write > .t-flow/.gitignore: is refused, and what it leads to is as it was | server/developers/state-folder/links | It does not write the file by which git ignores the rest through one |
| a link where T-Flow would write > .t-flow/flows.yaml, to a file that is not there: is refused, and none is made |  | Not covered: what it tests goes with #27 |
| a link where T-Flow would write > .t-flow, to a folder: is refused, and nothing is put there | server/developers/state-folder/links | It puts nothing in a folder that ".t-flow" leads to |
| a link where T-Flow would write > .t-flow/worktrees, to a folder: is refused, and nothing is put there | server/developers/state-folder/links | It puts nothing in a folder that ".t-flow/worktrees" leads to |
| the ignore file in .t-flow > hides the worktrees, and a state folder left in the checkout | server/developers/state-folder/what-git-ignores | Git does not see the worktrees |
| the ignore file in .t-flow > is written again only when it says something else | server/developers/state-folder/what-git-ignores | The file stays as it is while it says what it should |
|  | server/developers/state-folder/what-git-ignores | It is written again when it says something else |
