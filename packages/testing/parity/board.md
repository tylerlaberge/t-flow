# The board in the app

Which scenario covers each test of these nine files: the board and its rows, how the app says that something
waits on the human, the keys and the widths, the link to the server and what a restart leaves, and the first
seconds of a page. Where a test draws a page that another area describes, the scenarios of that area cover
it. A test that several scenarios cover has a row for each. `npm run parity` checks that nothing here is
missing or misspelled.

## e2e/test/ui/board.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the frame around the board > carries the wordmark, the repository and the two views | web/developers/board/around-the-board | The top bar names T-Flow with its version, the repository, and the two views |
| the frame around the board > the status bar says the app is linked to its server | web/developers/board/around-the-board | The status bar says that the app is linked to T-Flow, and at which address |
| the frame around the board > the meter counts the agents that run against the limit | web/developers/board/around-the-board | While there is room for more |
| a first run, before any work > says how to begin | web/developers/board/before-any-work | It says that there is nothing to do yet, and what comes next |
|  | web/developers/board/before-any-work | "See your flows" leads to the Flows view |
| a first run, before any work > draws the default flow, with its shape in a line | web/developers/board/before-any-work | It draws the flow that the work would follow, and says where flows are kept |
| a first run, before any work > shows the checks made at start-up | web/developers/board/before-any-work | It shows the checks that T-Flow made as it started |
| a first run, before any work > gives way to the board once there is work | web/developers/board/before-any-work | The first piece of work takes the place of all this, with no need to load the page again |
| work the agent has > is in flight, and its row says the agent has it and which step it is on | web/developers/board/what-a-row-says | Work in flight says what its agent does, or why none does anything |
| work the agent has > its row follows what the agent is doing, as it happens | web/developers/board/as-work-moves | A row says what its agent does, as it does it |
| work the agent has > can be paused or messaged from its row | web/developers/board/acting-from-a-row | What can be done depends on how the work stands |
|  | web/developers/board/acting-from-a-row | "Message the agent" leads to where the human can write to it |
| work the agent has > In flight keeps the order the work was added in | web/developers/board/as-work-moves | The rows of "In flight" stay where they are, whatever their agents do |
| work the agent has > beside work that came from an issue > its row says which issue the work came from, if it did, and which flow it follows | web/developers/board/what-a-row-says | It says which issue the work came from, if it came from one, and which flow it follows |
| work at a gate > moves to Needs you as the agent hands over, without a reload | web/developers/board/as-work-moves | Work whose agent hands over goes to the end of "Needs you" |
|  | web/developers/board/what-a-row-says | Work that waits on the human says what for, and since when |
| work at a gate > has a Review that opens the work on its handoff | web/developers/board/acting-from-a-row | "Review" leads to what the agent handed over |
| work at a gate > a step of the human’s own offers Mark done in place of Review | web/developers/board/acting-from-a-row | What can be done depends on how the work stands |
| work at a gate > Needs you lists the oldest wait first | web/developers/board/sections-on-the-page | What has waited longest on the human is first, whichever was added first |
| work at a gate > goes back to In flight once it is approved | web/developers/board/as-work-moves | Work that is approved goes back to "In flight", at its next step |
| the sections > each counts its rows, in two digits | web/developers/board/sections-on-the-page | Each section says how many rows it has, in two digits |
| the sections > a section with nothing in it is not shown | web/developers/board/sections-on-the-page | A section with nothing in it is not there |
| finished work > folds away under Done today, and opens to one-line rows | web/developers/board/sections-on-the-page | Until the human unfolds it, only its heading is there |
|  | web/developers/board/sections-on-the-page | Unfolded, each piece of work is one line, with how many cycles it took |
| finished work > leaves Needs you as it finishes | web/developers/board/as-work-moves | Work that is finished leaves "Needs you", and is counted under "Done today" |
| work that needs the human for another reason > a failure is in Needs you with its error, and Retry works from the row | web/developers/board/what-a-row-says | Work that waits on the human says what for, and since when |
|  | web/developers/board/acting-from-a-row | "Retry" has a failed agent try again |
| work that needs the human for another reason > a question is in Needs you with the question and a way to answer | web/developers/board/what-a-row-says | Work that waits on the human says what for, and since when |
|  | web/developers/board/acting-from-a-row | What can be done depends on how the work stands |
| work that is held > paused work stays in flight, says who paused it, and resumes from the row | web/developers/board/what-a-row-says | Work in flight says what its agent does, or why none does anything |
|  | web/developers/board/acting-from-a-row | "Resume" sets a paused agent going again |
| work in the queue > says its place and what it waits for, and the meter counts it | web/developers/board/what-a-row-says | Work in flight says what its agent does, or why none does anything |
|  | web/developers/board/around-the-board | While there is not, it says how much work waits for an agent |
| work in the queue > can be started now, over the limit | web/developers/board/acting-from-a-row | "Start now" starts queued work beyond the limit |
| a row > opens its work | web/developers/board/acting-from-a-row | The title of a row opens the page of its work |
| a row > carries a cycle chip from its second cycle on | web/developers/board/what-a-row-says | From the second cycle on it says which cycle the work is in |
| a row > leaves the board when its work is removed | web/developers/board/as-work-moves | Work that is discarded leaves the board |

## e2e/test/ui/attention.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the pill in the top bar > says All clear when nothing waits | web/developers/attention/what-waits-on-the-human | When nothing waits, it says so |
| the pill in the top bar > counts what waits on the human: gates, questions and failures | web/developers/attention/what-waits-on-the-human | It counts gates, questions and failures, and nothing that the agents have |
| the pill in the top bar > says "needs" for one | web/developers/attention/what-waits-on-the-human | Of one thing it says "needs" |
| the pill in the top bar > follows the work as it changes hands | web/developers/attention/what-waits-on-the-human | It counts one more as soon as an agent hands over |
|  | web/developers/attention/what-waits-on-the-human | It counts one less as soon as the human has decided |
| the pill in the top bar > opens a list of what waits, oldest first, each saying what to do | web/developers/attention/what-waits-on-the-human | What has waited longest is first, and each line says what to do |
| the pill in the top bar > each line of the list opens its work | web/developers/attention/what-waits-on-the-human | Each line opens its work, where the human is needed |
| the pill in the top bar > is on every view | web/developers/attention/what-waits-on-the-human | It is there on \<view> |
| the N key > opens the thing that has waited longest | web/developers/attention/the-next-thing-that-waits | From the board it opens what has waited longest |
| the N key > from a piece of work, opens the next one waiting | web/developers/attention/the-next-thing-that-waits | From the page of work that waits it opens the one after it: what began to wait after it |
| the N key > does nothing when nothing waits | web/developers/attention/the-next-thing-that-waits | When nothing waits, the human stays where they are |
| the tab’s title > leads with the count, then the oldest thing waiting and its work | web/developers/attention/the-tab-of-the-browser | First how much, then the thing to do, then its work |
| the tab’s title > says how many agents work when nothing waits | web/developers/attention/the-tab-of-the-browser | When nothing waits it says how many agents work |
| the tab’s title > is plain when there is no work | web/developers/attention/the-tab-of-the-browser | When there is no work it is the name alone |
| the tab’s title > changes as soon as something waits | web/developers/attention/the-tab-of-the-browser | It changes as soon as something waits |
| the tab’s icon > gains a mark while something waits, and loses it after | web/developers/attention/the-tab-of-the-browser | The mark is there while the work is at a gate |
|  | web/developers/attention/the-tab-of-the-browser | It goes once the human has decided |
| a browser notification, while the developer is in another window > for a question, carries the question itself | web/developers/attention/while-in-another-window | For a question it is titled with the question |
| a browser notification, while the developer is in another window > for a failure, carries the error | web/developers/attention/while-in-another-window | For a failure it says the error |
| a browser notification, while the developer is in another window > is not raised for a step that ends with no gate, nor for what the agent says | web/developers/attention/while-in-another-window | Not for what an agent says, nor for a step that ends at no gate |
| a browser notification, while the developer is in another window > is not raised for what already waited when the app was opened | web/developers/attention/while-in-another-window | Not for what waited already when the app was opened |
| a browser notification, while the developer is in another window > for work that came from an issue > is raised when a gate opens: the step to do, then the work and where it stands | web/developers/attention/while-in-another-window | At a gate it is titled with the step to do, and says the work, its issue, and where it stands |
| while the developer is looking at the app > no notification is raised: the board itself shows it | web/developers/attention/while-in-another-window | Not while the human looks at the app, which shows it anyway |

## e2e/test/ui/keys-and-widths.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| keys > G then F goes to Flows, and G then B to the board | web/developers/keys/from-the-keyboard | G and F lead to the Flows view |
|  | web/developers/keys/from-the-keyboard | G and B lead to the board |
| keys > J and K move along the rows of the board, and Enter opens the one in focus | web/developers/keys/from-the-keyboard | "\<keys>" leads to \<where> |
|  | web/developers/keys/from-the-keyboard | Enter opens the row in focus |
| keys > 1 to 4 pick the tabs of a piece of work | web/developers/keys/from-the-keyboard | \<key> opens "\<tab>" |
| keys > a key typed into a box is only a letter | web/developers/keys/from-the-keyboard | What the keys would do does not happen |
| keys > the tabs of a piece of work are a tab list: arrows move between them | web/developers/keys/from-the-keyboard | The arrows move from one tab to the next, and open it |
| keys > the question mark lists the keys | web/developers/keys/from-the-keyboard | The question mark lists the keys |
| keys > a control reached with Tab shows that it has the focus | web/developers/keys/from-the-keyboard | What is reached with the Tab key has a ring around it |
| at 1280 wide > the board fits without scrolling sideways | web/developers/window/narrower-than-usual | The board fits, with a flow of seven stages on it |
| at 1280 wide > a piece of work shows its session and its side pane side by side | web/developers/window/narrower-than-usual | The session and the handoff stand side by side |
| at 1000 wide > the board still fits, each row’s timeline on a line of its own | web/developers/window/narrower-than-usual | On the board the timeline of a row takes a line of its own |
| at 1000 wide > a piece of work gives up its rail, and keeps the way back to the board | web/developers/window/narrower-than-usual | The page of a piece of work gives up the list of all work, and the top bar leads back |
| for someone who asks for less motion > nothing on the board moves by itself | web/developers/window/less-motion | The mark of an agent at work holds still |

## e2e/test/ui/link-and-restart.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| when the server stops > the app says the link is lost, and how to bring the server back | web/developers/link-to-the-server/when-t-flow-stops | The app says that the link is lost, and how to bring T-Flow back |
| when the server stops > the board keeps showing the work as it last was | web/developers/link-to-the-server/when-t-flow-stops | The board still shows the work as it was |
| when the server stops > nothing can be acted on until the link is back | web/developers/link-to-the-server/when-t-flow-stops | Nothing can be done until T-Flow is back |
|  | web/developers/link-to-the-server/linking-up-again | It does so by itself, and everything can be done again |
| when the server is back > the app links up again by itself, and the banner goes | web/developers/link-to-the-server/linking-up-again | It does so by itself, and everything can be done again |
| when the server is back > Retry now links up without waiting | web/developers/link-to-the-server/linking-up-again | "Retry now" links up at once |
| when the server is back > says what was restored, and that nothing was lost | web/developers/restarting/what-was-restored | It says how much there was of each, and that nothing was lost |
| when the server is back > the banner can be dismissed, and stays away | web/developers/restarting/what-was-restored | It stays away when the page is loaded again |
| when the server is back > a dismissed banner is back when the server restarts again | web/developers/restarting/what-was-restored | It is back when T-Flow restarts once more, since that is news |
| when the server is back > the banner is there for an app opened after the restart, too | web/developers/restarting/what-was-restored | It is there for an app that is opened later, too |
| when the server is back > a first start shows no such banner | web/developers/restarting/what-was-restored | The first start has nothing to say |
| work that was restored > an agent that resumed carries a Resumed tag, and works on | web/developers/restarting/work-that-was-taken-up-again | Its row says that it was resumed, and follows what it does |
| work that was restored > an agent cut off in a command is in Needs you, asking whether to run it again | web/developers/restarting/work-that-was-taken-up-again | Its row is under "Needs you", and asks whether to run the command again |
| work that was restored > Resume on its row sets it going | web/developers/restarting/work-that-was-taken-up-again | "Resume" on that row sets it going |
| work that was restored > its session marks the stop, and shows the command as cut off | web/developers/restarting/work-that-was-taken-up-again | Its session has a mark where the server stopped, and shows the command as cut off |
| work that was restored > a session opened before the crash is whole after it | web/developers/restarting/work-that-was-taken-up-again | Its session is whole, though the page was open all the time |

## e2e/test/ui/first-seconds.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| while the project is still on its way > Copy path is off, and copies the path once that is known | web/developers/opening-the-app/before-everything-is-there | The path of the flows file cannot be copied |
|  | web/developers/opening-the-app/before-everything-is-there | It can as soon as the project is |
| while the repositories are still on their way > work cannot be started: where it goes is not known. Then it goes to the one you opened | web/developers/opening-the-app/before-everything-is-there | No work can be started, since it is not known where it would go |
|  | web/developers/opening-the-app/before-everything-is-there | As soon as they are, work goes to the one that T-Flow was opened in |
| while the repositories are still on their way > everything else that the page needs has been asked for: nothing waits for them | web/developers/opening-the-app/before-everything-is-there | The project of that one is asked for meanwhile, so that it does not wait for them too |
|  | web/developers/opening-the-app/before-everything-is-there | It is not asked for again when they come |
| while the flows are still on their way > nothing is said of how many there are, and no work can follow one | web/developers/opening-the-app/before-everything-is-there | It is not said how many there are |
|  | web/developers/opening-the-app/before-everything-is-there | No work can be started, since it would follow no flow |
|  | web/developers/opening-the-app/before-everything-is-there | Both change as soon as they are |
| while the work is still on its way > it is not said that all is clear | web/developers/opening-the-app/before-everything-is-there | It is not said that nothing waits |
|  | web/developers/opening-the-app/before-everything-is-there | The human is told as soon as it is |

## packages/web/test/app/app-drawn.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the board, drawn > counts each section in its heading, and names each row for its work | web/developers/board/sections-on-the-page | Each section says how many rows it has, in two digits |
|  | web/developers/board/what-a-row-says | Work that waits on the human says what for, and since when |
|  | web/developers/board/what-a-row-says | The edge of a row is in the color of whoever has the turn |
|  | web/developers/timeline/where-the-work-stands | At a gate |
| the board, drawn > says what each row needs, in the words the human acts on | web/developers/board/what-a-row-says | Work that waits on the human says what for, and since when |
|  | web/developers/board/what-a-row-says | Work in flight says what its agent does, or why none does anything |
| the board, drawn > the frame says the meter, the pill, the repository and the link | web/developers/board/around-the-board | While there is not, it says how much work waits for an agent |
|  | web/developers/attention/what-waits-on-the-human | It counts gates, questions and failures, and nothing that the agents have |
|  | web/developers/board/around-the-board | The top bar names T-Flow with its version, the repository, and the two views |
|  | web/developers/board/around-the-board | The status bar says that the app is linked to T-Flow, and at which address |
|  | web/developers/board/around-the-board | Of the 5-hour limit, and of the weekly one, with when each resets |
|  | web/developers/attention/the-tab-of-the-browser | First how much, then the thing to do, then its work |
|  | web/developers/attention/the-tab-of-the-browser | The mark is there while the work is at a gate |
| the board, drawn > with no work says how to begin, and draws the default flow | web/developers/board/before-any-work | It says that there is nothing to do yet, and what comes next |
|  | web/developers/board/before-any-work | It draws the flow that the work would follow, and says where flows are kept |
|  | web/developers/board/before-any-work | It shows the checks that T-Flow made as it started |
|  | web/developers/attention/the-tab-of-the-browser | When there is no work it is the name alone |
| a piece of work at a gate, drawn > heads the handoff with its gate, and says where each choice leads | web/developers/work-page/the-head-of-the-page | It has the title of the work, and says whose turn it is |
|  | web/developers/gates/the-handoff | It is headed by the gate that it waits at, and by the title that the agent gave it |
|  | web/developers/gates/the-handoff | Headings, bold words, code, lists and tables are drawn as such |
|  | web/developers/gates/where-a-decision-leads | To the next step, or back to a stage as the next cycle |
|  | web/developers/work-page/which-tab-opens | At a gate it opens at "Handoff" |
| a piece of work at a gate, drawn > the rail folds the board beside it, and marks the work that is open | web/developers/work-page/the-list-of-all-work | It has the sections of the board, and marks the work that is open |
|  | web/developers/questions/question-in-the-session | The head of the page says so, and the line over the session, the timeline and the list of all work |
| a piece of work the agent has, drawn > opens on Details, with its facts and the agent’s todo list | web/developers/work-page/which-tab-opens | While the agent works it opens at "Details" |
|  | web/developers/work-page/details | Its flow, its cycle, its branch, its worktree and its links |
|  | web/developers/work-page/details | The tokens, with about what they cost |
|  | web/developers/work-page/details | The step, and the todo list of the agent |
|  | web/developers/sessions/todo-list-of-an-agent | One line says how far the agent is, and opens to the whole list |
|  | web/developers/attachments/the-files-of-the-work | The tab counts them |
| a piece of work the agent has, drawn > draws every kind of line of its session | web/developers/sessions/watching-an-agent | The line over the session says what the agent is doing, until it waits for the human |
|  | web/developers/sessions/watching-an-agent | Its words are drawn from markdown |
|  | web/developers/sessions/marks-in-a-session | Where a step began, and where the human decided and what they wrote |
|  | web/developers/sessions/marks-in-a-session | Under the mark of a step the human can open what the agent was told there |
|  | web/developers/sessions/tool-calls-of-an-agent | A thought is a line that says how long it took, and opens to the thought |
|  | web/developers/sessions/tool-calls-of-an-agent | The line says the tool, what it was called with, and how it ended |
|  | web/developers/sessions/tool-calls-of-an-agent | It opens to what the call printed |
|  | web/developers/sessions/tool-calls-of-an-agent | While the call runs the line says so, and then how it ended |
|  | web/developers/sessions/stopping-an-agent | The human pauses the agent |
|  | web/developers/questions/answering-in-the-session | The line of an answered question opens to what was asked |
|  | web/developers/messages/writing-from-the-session | The box says that the agent is at work, and that a message will queue |
|  | web/developers/messages/writing-from-the-session | While a tool call runs the message is shown as queued, with when the agent reads it |
| a piece of work the agent has, drawn > says on the Handoff tab that nothing waits, and what the next gate is | web/developers/gates/no-gate-open | It says where the agent is, and which gate comes next |
|  | web/developers/gates/no-gate-open | The last handoff can still be read, with what the human decided |
|  | web/developers/gates/words-around-a-handoff | The last handoff is headed with the stage and the step that it came from |
| a piece of work the agent has, drawn > tells its history, each decision with the human’s note | web/developers/work-page/history | The newest cycle is first, and each has what happened in it, with what the human wrote |
| a question from the agent, drawn > is a card with its answers as buttons, and turns the composer into the place to answer | web/developers/questions/question-in-the-session | It appears where the agent asked it |
|  | web/developers/questions/question-in-the-session | The box under the session is there to answer |
|  | web/developers/questions/question-in-the-session | The head of the page says so, and the line over the session, the timeline and the list of all work |
| the Flows view, drawn > sums up each flow and tables its steps | web/developers/flows/a-flow-drawn | Its shape is summed up in a line |
|  | web/developers/flows/the-flows-view | It says how much work is on each flow now, and does not count what is finished |
|  | web/developers/flows/a-flow-drawn | Where every gate sends work back to one stage, a line says so |
|  | web/developers/flows/a-flow-drawn | The row of the gate "\<gate>" says "\<where>" |
|  | web/developers/flows/a-flow-drawn | The drawing has its stages, and its steps with who does each |
|  | web/developers/attention/the-tab-of-the-browser | It says the same on the Flows view |
| the Add work form, drawn > offers each flow with its shape, and says when the work would start | web/developers/adding-work/picking-a-flow | Every flow is offered with its shape, and the default one is picked |
|  | web/developers/adding-work/describing-work | With every agent busy, it queues, and the form says where |
|  | web/developers/adding-work/naming-the-branch | The branch is shown before the work starts, named for the issue |
| what is true of the whole app, drawn > a lost link says so, and how to bring the server back | web/developers/link-to-the-server/when-t-flow-stops | The app says that the link is lost, and how to bring T-Flow back |
|  | web/developers/link-to-the-server/when-t-flow-stops | Nothing can be done until T-Flow is back |
| what is true of the whole app, drawn > restored work is told, each count in its own words | web/developers/restarting/what-was-restored | It says how much there was of each, and that nothing was lost |
|  | web/developers/restarting/what-was-restored | "\<words>" |
| what is true of the whole app, drawn > nobody is told that nothing was lost, once a worktree is gone | web/developers/restarting/what-was-restored | Where a worktree is gone, it says so, and not that nothing was lost |
| a step that is the human’s alone, drawn > shows the flow’s guidance and one thing to do | web/developers/gates/a-step-of-your-own | It says what the flow says of it, and cannot be sent back |
|  | web/developers/gates/words-around-a-handoff | Beside the button of the last step it says that the work is finished by it |
| the files of a piece of work, drawn > are counted by who added them, each saying who and at which stage | web/developers/attachments/the-files-of-the-work | The list can be narrowed to the files of the agent, or to those of the human |
|  | web/developers/attachments/the-files-of-the-work | Each file says who added it, and at which stage, the oldest first |
|  | web/developers/attachments/a-file-shown-large | A recording plays in place, with its caption and who made it |
|  | web/developers/attachments/a-file-shown-large | It can be downloaded, under its own name |

## packages/web/test/app/app-live.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| as the server says what changed > a row moves to Needs you when its agent hands over, last in line | web/developers/board/as-work-moves | Work whose agent hands over goes to the end of "Needs you" |
| as the server says what changed > a notification is raised only while the human is in another window | web/developers/attention/while-in-another-window | Once they turn to another window, they are notified of what comes from then on |
| as the server says what changed > work that is removed leaves the board, and its own page says so | web/developers/board/as-work-moves | Work that is discarded leaves the board |
|  | web/developers/work-page/no-such-work | Work that is discarded while its page is open |
| as the server says what changed > a line written to the open session joins its transcript, and a call is rewritten in place | web/developers/sessions/watching-an-agent | What the agent says appears as it says it |
|  | web/developers/sessions/tool-calls-of-an-agent | While the call runs the line says so, and then how it ended |
|  | web/developers/messages/when-a-queued-message-goes-in | Once the call has ended, it goes in when the agent next reads |
| an action of a store > still acts on its store when it is handed to a button as it is | web/maintainers/stores/actions-of-a-store | "\<action>" still acts on its store |
| when the link to the server is lost > nothing can be acted on, and everything is read again once it is back | web/developers/link-to-the-server/when-t-flow-stops | Nothing can be done until T-Flow is back |
|  | web/developers/link-to-the-server/linking-up-again | It does so by itself, and everything can be done again |
|  | web/developers/link-to-the-server/linking-up-again | The app then shows what has happened meanwhile |
| the Restored banner, once it is dismissed > stays away when the link was lost and the server is still the same | web/developers/restarting/what-was-restored | It stays away when the link was lost for a moment |
| the Restored banner, once it is dismissed > is back when another server has taken the work over | web/developers/restarting/what-was-restored | It is back when T-Flow restarts once more, since that is news |
| deciding at a gate > approving says what the agent is starting, and offers the next thing waiting | web/developers/gates/approving | The work moves on, and the human is told what the agent is starting |
|  | web/developers/gates/approving | A note that they wrote reaches the agent |
|  | web/developers/gates/approving | The offer leads to it |
|  | web/developers/gates/approving | Of several, it is the one that has waited longest |
| deciding at a gate > a request for changes waits for its note, and names where the work goes back to | web/developers/gates/requesting-changes | They are asked for a note first, and told what will happen |
|  | web/developers/gates/requesting-changes | Once there is a note, the work can be sent back with it |
| keys > G then F goes to Flows, and N opens the thing that has waited longest | web/developers/keys/from-the-keyboard | G and F lead to the Flows view |
|  | web/developers/attention/the-next-thing-that-waits | From the Flows view too it opens what has waited longest |
| keys > a number picks a tab of the open work, or an answer when its agent asks | web/developers/keys/from-the-keyboard | \<key> opens "\<tab>" |
|  | web/developers/questions/answering-in-the-session | The number keys pick an answer |
| keys > J and K move along the rows of the board, top to bottom | web/developers/keys/from-the-keyboard | "\<keys>" leads to \<where> |

## packages/web/test/stores/attention/attention-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what waits on the human > is gates, questions and failures, and nothing the agents have | web/developers/attention/what-waits-on-the-human | It counts gates, questions and failures, and nothing that the agents have |
| what waits on the human > the pill says "needs" for one, and All clear for none | web/developers/attention/what-waits-on-the-human | Of one thing it says "needs" |
|  | web/developers/attention/what-waits-on-the-human | When nothing waits, it says so |
| what waits on the human > is listed oldest first, each saying what to do | web/developers/attention/what-waits-on-the-human | What has waited longest is first, and each line says what to do |
| the next thing waiting > from the board is the one that has waited longest | web/developers/attention/the-next-thing-that-waits | From the board it opens what has waited longest |
| the next thing waiting > from a piece of work that waits is the one after it | web/developers/attention/the-next-thing-that-waits | From the page of work that waits it opens the one after it: what began to wait after it |
|  | web/developers/attention/the-next-thing-that-waits | From the page of work that waits it opens the one after it: from the last, the first again |
| the next thing waiting > is nothing when nothing else waits | web/developers/attention/the-next-thing-that-waits | When nothing waits but the work that is open, the human stays there |
|  | web/developers/attention/the-next-thing-that-waits | When nothing waits, the human stays where they are |
| a notification for work that began to wait > at a gate leads with the step to do, then the work and where it stands | web/developers/attention/while-in-another-window | At a gate it is titled with the step to do, and says the work, its issue, and where it stands |
| a notification for work that began to wait > for a failure carries the error | web/developers/attention/while-in-another-window | For a failure it says the error |

## packages/web/test/stores/link/link-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a page that opens without the key > is not called lost before the server has said why it does not answer | web/developers/link-to-the-server/a-page-that-hears-nothing | Before T-Flow has said why it does not answer, the page does not call the link lost |
|  | web/developers/link-to-the-server/a-page-that-hears-nothing | Once T-Flow has said so, the page says that it has no key, and lets nothing be done |
| a page that opens without the key > links up by itself once the browser has the key | web/developers/link-to-the-server/a-page-that-hears-nothing | It links up by itself once the browser has the key |
| a page that opens without the key > goes on having none for as long as the server says so | web/developers/link-to-the-server/a-page-that-hears-nothing | It goes on saying so for as long as the browser has none |
| a page that opens with no server there > is lost, not without a key | web/developers/link-to-the-server/a-page-that-hears-nothing | Nothing is said of a key |
| a page that was linked > is lost at once when the stream drops | web/developers/link-to-the-server/a-page-that-hears-nothing | The link is lost as soon as nothing comes from T-Flow any more |
| a page that was linked > has no key as soon as any request is refused for want of it | web/developers/link-to-the-server/a-page-that-hears-nothing | It has no key as soon as T-Flow refuses anything for want of it |
