# Stages, gates, handoffs, attachments and the timeline

Which scenario covers each test of these eleven files. A test that several scenarios cover has a row for
each. The rules of a piece of work by themselves, in `work.unit.ts`, are spread over the subjects that they
are about: gates, pausing, the queue, failures, questions, messages, restarts and the limits of the plan.

## e2e/test/api/stages.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a handoff before a gate > stops the work at the human’s step | server/developers/gates/a-gate-opens | The work stops at the gate and needs the human, and its agent gives up its place |
| a handoff before a gate > shows the human what the agent handed over | server/developers/gates/a-gate-opens | The human has everything to judge that the agent handed over |
| a handoff before a gate > puts the handoff’s brief on the work’s live line | server/developers/gates/a-gate-opens | The brief is what happens now |
| a handoff before a gate > needs a title | server/developers/gates/a-gate-opens | A handoff without a title is refused, and the agent is still on its step |
| approving a gate > starts the next step, and the agent is told its guidance | server/developers/gates/approving | The next step starts, with nothing left to judge |
|  | server/developers/gates/approving | The agent is told its next step, and what the flow says of it |
| approving a gate > passes the human’s note on to the agent | server/developers/gates/approving | The agent is told the note that the human approved with |
| approving a gate > records the decision on the handoff that was judged | server/developers/gates/approving | The handoff that was judged carries the decision and its note |
| approving a gate > is refused when no gate is open | server/developers/gates/approving | While the agent is on its step, there is nothing to approve |
| approving a gate > is refused for work that does not exist | server/developers/gates/approving | Work that does not exist is not found |
| a handoff with no gate after it > moves the agent straight on to its next step | server/developers/gates/no-gate-between | The agent is on its next step at once, and is told what the flow says of it |
| a handoff with no gate after it > is kept, though nobody judged it | server/developers/gates/no-gate-between | What was handed over is kept, though nobody judged it |
| a handoff with no gate after it > moves on within a stage that has two steps of the agent’s | server/developers/gates/no-gate-between | So it goes within a stage that has two steps of the agent's |
| a step that is the human’s alone > waits on the human with nothing handed over | server/developers/gates/a-step-of-your-own | The work waits for the human, with nothing handed over |
| a step that is the human’s alone > is completed by the human, which finishes work on its last step | server/developers/gates/a-step-of-your-own | Work whose last step the human completes is finished |
| how far the work has come > each step of the flow says whether it is done, current or still to do | server/developers/progress/how-far-the-work-is | At a gate the steps before it are done, and those after it are still to do |
| how far the work has come > a step the agent is on is working | server/developers/progress/how-far-the-work-is | The step that the agent is on is being worked on |
| how far the work has come > every step of finished work is done | server/developers/progress/how-far-the-work-is | Every step of finished work is done |
| a flow of any shape > a three-stage flow runs from its first step to done | server/developers/gates/flows-of-any-shape | Three stages: the work takes each step in order, and waits for the human at the last two |
| a flow of any shape > a seven-stage flow stops at each of its five gates and nowhere else | server/developers/gates/flows-of-any-shape | Seven stages: the work stops at each of the five gates, and nowhere else |
| finished work > gives up its worktree and keeps its branch | server/developers/gates/finished-work | Its worktree is gone, and its branch is not |
| finished work > stays on the list of work | server/developers/gates/finished-work | It stays on the board, as done |
| what an agent cannot do > hand over while the human is deciding | server/developers/gates/a-gate-opens | No agent hands over while the human decides |
| what an agent cannot do > hand over work that is finished | server/developers/gates/a-gate-opens | No agent hands over once the work is finished |
| the pull request of a piece of work > is the one its agent links in a handoff | server/developers/handoffs/pull-request | Once its agent links one, the work has it |
| the pull request of a piece of work > is none until a handoff links one | server/developers/handoffs/pull-request | Work has none until a handoff links one |

## e2e/test/api/attachments.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a file the human adds > is kept with the work, with who added it and when in the flow | server/developers/attachments/files-of-the-human | The file is kept with the work, with who added it and when in the flow |
| a file the human adds > comes back byte for byte, as the kind of file it is | server/developers/attachments/files-of-the-human | It comes back byte for byte, as the kind of file it is |
| a file the human adds > can be added to work in any state, even finished | server/developers/attachments/files-of-the-human | Finished work takes a file too, which belongs to its last stage |
| a file the human adds > is refused for work that does not exist | server/developers/attachments/files-of-the-human | Work that does not exist takes none |
| a file the agent attaches > is copied from its worktree, with its caption | server/developers/attachments/files-of-the-agent | The file is copied from the worktree, with the caption that the agent gave it |
| a file the agent attaches > is a copy: it stays as it was when the agent changes its own file | server/developers/attachments/files-of-the-agent | It stays as it was when the agent changes its own file afterwards |
| a file the agent attaches > a file outside its worktree is refused | server/developers/attachments/files-of-the-agent | A file outside of it is refused |
| a file the agent attaches > a file that is not there is refused | server/developers/attachments/files-of-the-agent | A file that is not there is refused |
| files handed over with a step > are shown on the handoff and become attachments of the work | server/developers/handoffs/files | They are shown with the handoff, and the work has them from then on |
| files handed over with a step > a handoff that names a missing file is refused, and the step is not over | server/developers/handoffs/files | A handoff that names a file which is not there is refused, and the step is not over |
| the attachments of a piece of work > are listed oldest first, from both the human and the agent | server/developers/attachments/files-of-a-piece-of-work | Those of the human and of the agent are in one list, the oldest first |
| the attachments of a piece of work > carry the cycle they were added in | server/developers/attachments/files-of-a-piece-of-work | Each says in which cycle it was added |
| the attachments of a piece of work > a work with none has an empty list | server/developers/attachments/files-of-a-piece-of-work | Work that was given none has none |
| a recording, for the player > can be fetched a range at a time | server/developers/attachments/recording-in-parts | A player that asks for the bytes 100 to 199 gets the bytes 100 to 199 |
| a recording, for the player > a range past its end is refused | server/developers/attachments/recording-in-parts | One that asks for a part past the end gets none |
| a recording, for the player > an attachment that does not exist is not found | server/developers/attachments/files-of-the-human | A file that does not exist is not found |

## e2e/test/ui/gates.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the handoff > is headed by the gate it waits at and the agent’s title | web/developers/gates/the-handoff | It is headed by the gate that it waits at, and by the title that the agent gave it |
| the handoff > shows the agent’s summary drawn from its markdown: headings, lists, code, a table | web/developers/gates/the-handoff | Headings, bold words, code, lists and tables are drawn as such |
| the handoff > never runs markup an agent wrote into its summary | web/developers/gates/the-handoff | Markup that an agent wrote into it is neither drawn nor run |
| the handoff > shows its links, which open in a new tab | web/developers/gates/the-handoff | A link opens in a tab of its own |
| the handoff > shows the files handed over with it, each a way to its attachment | web/developers/gates/the-handoff | A file leads to where it is shown, among the attachments |
| the handoff > arrives without a reload when the agent hands over | web/developers/gates/the-handoff | It arrives while the human looks on, with no need to load the page again |
| the decision > says where each choice leads | web/developers/gates/where-a-decision-leads | To the next step, or back to a stage as the next cycle |
| the decision > says when approving leads to a step of the human’s own | web/developers/gates/where-a-decision-leads | Where the next step is the human's too, it says that it is theirs |
| the decision > names the stage a gate of its own returns to | web/developers/gates/where-a-decision-leads | Where the gate names a stage of its own to go back to, it says that one |
| the decision > stays in view while a long handoff scrolls | web/developers/gates/where-a-decision-leads | The choice stays in view while a long handoff scrolls |
| approving > moves the work on, and says what the agent is starting | web/developers/gates/approving | The work moves on, and the human is told what the agent is starting |
| approving > takes an optional note, which reaches the agent | web/developers/gates/approving | A note that they wrote reaches the agent |
| approving > works from the keyboard with Command and Enter | web/developers/gates/approving | Two keys do it as well |
| approving > offers the next thing waiting, oldest first | web/developers/gates/approving | The offer leads to it |
|  | web/developers/gates/approving | Of several, it is the one that has waited longest |
| approving > offers nothing next when nothing else waits | web/developers/gates/approving | Where nothing else waits, nothing is offered |
| requesting changes > asks for a note first, and says what will happen | web/developers/gates/requesting-changes | They are asked for a note first, and told what will happen |
| requesting changes > sends the work back once there is a note | web/developers/gates/requesting-changes | Once there is a note, the work can be sent back with it |
| requesting changes > a note written before pressing Request changes is kept | web/developers/gates/requesting-changes | A note that was written before is kept, and will do |
| requesting changes > Cancel returns to the two choices, and nothing is sent | web/developers/gates/requesting-changes | Cancel leads back to the two choices, and nothing is sent |
| a step that is the human’s alone > shows the flow’s guidance and one action, with no request for changes | web/developers/gates/a-step-of-your-own | It says what the flow says of it, and cannot be sent back |
| a step that is the human’s alone > puts the pull request beside the action | web/developers/gates/a-step-of-your-own | The pull request of the work is beside that button |
| a step that is the human’s alone > Mark as done finishes the work | web/developers/gates/a-step-of-your-own | The last step, marked as done, finishes the work |
| a step that is the human’s alone > a last step that follows the agent’s is a gate like any other: it has a handoff to judge | web/developers/gates/a-step-of-your-own | A last step that follows one of the agent's is a gate like any other |
|  | web/developers/gates/where-a-decision-leads | At the last step of the flow, approving finishes the work |
| when no gate is open > the Handoff tab says so, and what the next handoff will be | web/developers/gates/no-gate-open | It says where the agent is, and which gate comes next |
| when no gate is open > the last handoff stays readable, with what the human decided | web/developers/gates/no-gate-open | The last handoff can still be read, with what the human decided |
| when no gate is open > before any handoff there is nothing to show | web/developers/gates/no-gate-open | Before the first handoff there is none to read |
| an approval that is refused > says why, in the color of what went wrong | web/developers/gates/approving | The reason stands under the handoff, as something that went wrong |

## e2e/test/ui/attachments.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work with no attachments > says what will appear here, and offers to add a file | web/developers/attachments/the-files-of-the-work | Work with none says what will appear there, and offers to add one |
| the files of a piece of work > are listed oldest first, each with who added it and at which stage | web/developers/attachments/the-files-of-the-work | Each file says who added it, and at which stage, the oldest first |
| the files of a piece of work > are counted on the tab | web/developers/attachments/the-files-of-the-work | The tab counts them |
| the files of a piece of work > can be narrowed to the agent’s or the human’s, each with its count | web/developers/attachments/the-files-of-the-work | The list can be narrowed to the files of the agent, or to those of the human |
| the files of a piece of work > a file the agent attaches appears without a reload | web/developers/attachments/the-files-of-the-work | One that the agent attaches appears there, with no need to load the page again |
| the picked file > a recording plays in place, with its caption and who made it | web/developers/attachments/a-file-shown-large | A recording plays in place, with its caption and who made it |
| the picked file > a screenshot is shown as a picture | web/developers/attachments/a-file-shown-large | A screenshot is shown as a picture |
| the picked file > a text file is shown as its text | web/developers/attachments/a-file-shown-large | A text file is shown as its text |
| the picked file > the newest recording is picked to begin with, and picking another shows it | web/developers/attachments/a-file-shown-large | A recording comes before a file that is newer |
|  | web/developers/attachments/a-file-shown-large | Of two recordings it is the newer |
|  | web/developers/attachments/a-file-shown-large | The human picks another from the list |
| the picked file > can be downloaded under its own name | web/developers/attachments/a-file-shown-large | It can be downloaded, under its own name |
| adding a file > uploads it as the human’s, at the stage the work is in | web/developers/attachments/the-files-of-the-work | A file that the human adds there is theirs, at the stage that the work is in |

## e2e/test/ui/timeline.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a timeline says where the work stands > while the agent works | web/developers/timeline/where-the-work-stands | While its agent works |
| a timeline says where the work stands > at a gate | web/developers/timeline/where-the-work-stands | At a gate |
| a timeline says where the work stands > when the agent asks, fails or is paused | web/developers/timeline/where-the-work-stands | While its agent asks, once it has failed, and while it is paused |
| a timeline says where the work stands > when the work is done | web/developers/timeline/where-the-work-stands | Once the work is done |
| a timeline says where the work stands > and which cycle it is, from the second on | web/developers/timeline/where-the-work-stands | From the second cycle on it says which one it is |
| a node for every step > says the step, who does it and its state | web/developers/timeline/each-step | A finished step says how long it took, and the current one how long it has run |
| a node for every step > says how long a finished step took, and how long the current one has run | web/developers/timeline/each-step | A finished step says how long it took, and the current one how long it has run |
| a node for every step > a working step, an asking one, a failed one, a paused one | web/developers/timeline/where-the-work-stands | While its agent asks, once it has failed, and while it is paused |
|  | web/developers/timeline/where-the-work-stands | It follows the work as that moves, with no need to load the page again |
| a node for every step > follows the work as it moves, without a reload | web/developers/timeline/where-the-work-stands | It follows the work as that moves, with no need to load the page again |
| a flow of any shape > three stages draw as three, seven as seven | web/developers/timeline/each-step | A flow of three stages, one of which has two steps |
|  | web/developers/timeline/each-step | A flow of seven stages, one of which has two steps of the agent's |
|  | web/developers/timeline/each-step | Seven stages fit on the board of a window that is 1440 wide |
| a flow of any shape > a stage with two steps of the agent’s draws both | web/developers/timeline/each-step | A flow of seven stages, one of which has two steps of the agent's |
| a flow of any shape > the current stage is always named in full | web/developers/timeline/each-step | The current stage is named in full, however little room there is |
| a flow of any shape > fits the board at 1440 wide without making it scroll sideways | web/developers/timeline/each-step | Seven stages fit on the board of a window that is 1440 wide |
| after changes were requested > the timeline shows the new cycle, and marks where the work was sent back from and to | web/developers/timeline/each-step | A mark under the steps says so, and so does the gate |
| after changes were requested > work that was never sent back has no such mark | web/developers/timeline/each-step | Work that was never sent back has no such mark |
| the large timeline of a piece of work > names every step under its node | web/developers/timeline/on-the-page-of-the-work | Every stage and every step is named |
| the large timeline of a piece of work > a finished step is a link to that moment in the session | web/developers/timeline/on-the-page-of-the-work | A finished step leads to where it began in the session |

## e2e/test/ui/work-view.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the header of a piece of work > shows its title and whose turn it is | web/developers/work-page/the-head-of-the-page | It has the title of the work, and says whose turn it is |
| the header of a piece of work > described work has no link | web/developers/work-page/the-head-of-the-page | Work that was described has no link |
| the header of a piece of work > shows the branch, which copies its name | web/developers/work-page/the-head-of-the-page | The branch is there to be copied |
| the header of a piece of work > links to the pull request once the agent hands one over | web/developers/work-page/the-head-of-the-page | The pull request is linked as soon as the agent hands it over |
| the header of a piece of work > shows the cycle from the second on, as a way into History | web/developers/work-page/the-head-of-the-page | In the first cycle there is nothing to say |
|  | web/developers/work-page/the-head-of-the-page | The cycle leads into the history of the work |
| the header of a piece of work > names the work in the tab title | web/developers/work-page/the-head-of-the-page | The tab of the browser has the title of the work |
| the header of a piece of work > of work that came from an issue > links to the GitHub issue the work came from | web/developers/work-page/the-head-of-the-page | The issue that the work came from is linked |
| which tab opens > Details while the agent works | web/developers/work-page/which-tab-opens | While the agent works it opens at "Details" |
| which tab opens > Handoff when a gate is open | web/developers/work-page/which-tab-opens | At a gate it opens at "Handoff" |
| which tab opens > Handoff as soon as the agent hands over, if the human had not picked a tab | web/developers/work-page/which-tab-opens | It turns to "Handoff" as soon as the agent hands over |
|  | web/developers/work-page/which-tab-opens | A tab that the human picked stays, whatever the agent hands over |
| which tab opens > the tab the address names | web/developers/work-page/which-tab-opens | An address may name the tab Attachments |
| which tab opens > a picked tab is kept in the address, so a reload opens it again | web/developers/work-page/which-tab-opens | A tab that the human picked is in the address, and opens again when the page is loaded again |
| the rail > lists all work in the board’s sections, and marks the one that is open | web/developers/work-page/the-list-of-all-work | It has the sections of the board, and marks the work that is open |
| the rail > hops to another piece of work | web/developers/work-page/the-list-of-all-work | It leads to another piece of work |
| the rail > follows the board as work changes hands | web/developers/work-page/the-list-of-all-work | It follows the work as it changes hands |
| the rail > leads back to the board | web/developers/work-page/the-list-of-all-work | It leads back to the board |
| Details > tells what the work is, as it was described | web/developers/work-page/details | It has the work as the human described it |
| Details > lists the facts: flow, cycle, branch and worktree | web/developers/work-page/details | Its flow, its cycle, its branch, its worktree and its links |
| Details > says when changes were requested, and where | web/developers/work-page/details | The cycle, with where the human asked for changes |
| Details > shows what the agent is on now, with its todo list | web/developers/work-page/details | The step, and the todo list of the agent |
| Details > shows what the work has cost so far | web/developers/work-page/details | The tokens, with about what they cost |
| Details > tells how long each stage of this cycle took the agent, and waited on the human | web/developers/work-page/details | The stages that the work came to are in a table |
| History > tells each cycle, newest first, with the human’s notes quoted | web/developers/work-page/history | The newest cycle is first, and each has what happened in it, with what the human wrote |
| History > each decision links to the handoff that was judged | web/developers/work-page/history | A decision leads to the handoff that was judged |
|  | web/developers/work-page/history | That holds where a later handoff waits on the human now |
| stopping and discarding > is under More, and asks first, naming what will go | web/developers/work-page/discarding | "Stop and discard" is under "More", and says what will go |
|  | web/developers/work-page/discarding | Until the human says yes, the agent works on |
| stopping and discarding > confirming removes the work and returns to the board | web/developers/work-page/discarding | Yes discards the work, and leads back to the board |
| stopping and discarding > cancelling keeps the work | web/developers/work-page/discarding | "Keep it" leaves the work as it was |
| pausing from the header > Pause holds the agent, and Resume sets it going again | web/developers/work-page/the-head-of-the-page | The human pauses it |
|  | web/developers/work-page/the-head-of-the-page | The human resumes it |
| an address that names no work > says so, and leads back to the board | web/developers/work-page/no-such-work | It leads back to the board |
| an address that names no work > work removed while it is open says so too | web/developers/work-page/no-such-work | Work that is discarded while its page is open |

## packages/server/test/work/work.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| new work > starts on its first step, and its agent is told the work and the step | server/developers/adding-work/in-your-own-words | The work starts at the first step of the default flow, with its agent working |
|  | server/agents/instructions/described-work | The agent is told the work, the step it is on and what that step asks |
|  | server/developers/queue/work-that-waits | It starts once a place comes free, and its agent is told its first step |
| new work > queues when no place is free, and its agent is told nothing until it starts | server/developers/queue/work-that-waits | Its agent is told nothing until it starts |
|  | server/developers/queue/work-that-waits | It starts once a place comes free, and its agent is told its first step |
| work from a link > takes the title its agent gives it, and another once the agent knows better | server/developers/adding-work/title-from-the-agent | The agent can give it another title, once it knows better |
|  | server/developers/adding-work/title-from-the-agent | What cannot be seen in it, and the space around it, is left out |
|  | server/developers/adding-work/title-from-the-agent | Neither its link nor its branch changes, which the agent works on by then |
| work from a link > keeps the title it has when it is given none that will do | server/developers/adding-work/title-from-the-agent | A title of two lines is refused, and the work is called what it was |
| work described in words > has the title the human gave it: its agent may not give it another | server/developers/adding-work/in-your-own-words | Its agent cannot give it another title |
| the links of a piece of work > are what it came from, then each its agent hands over, once and in order | server/developers/links/the-same-link | What the work came from is first, then come those of its agent, in the order in which it handed them over |
| the links of a piece of work > are the same where a site takes them for the same, however they are written | server/developers/links/the-same-link | On a site that T-Flow knows, capitals make no other link |
|  | server/developers/links/the-same-link | On any other site they may lead to another page |
| a handoff > before another step of the agent’s moves straight on to it | server/developers/gates/no-gate-between | The agent is on its next step at once, and is told what the flow says of it |
| a handoff > before a step of the human’s opens a gate on what was handed over, and frees the place | server/developers/gates/a-gate-opens | The work stops at the gate and needs the human, and its agent gives up its place |
|  | server/developers/gates/a-gate-opens | The human has everything to judge that the agent handed over |
| a handoff > is refused while the human is deciding | server/developers/gates/a-gate-opens | No agent hands over while the human decides |
| approving > gives the handoff that was judged, and moves on to a step of the human’s own | server/developers/gates/approving | Where the next step is the human's too, the work waits there, with nothing to judge |
| approving > the last step finishes the work: its agent goes, and its worktree | server/maintainers/moves/what-follows-a-move | Once the last step is approved, the agent is let go before its worktree is given up |
|  | server/developers/gates/a-step-of-your-own | Work whose last step the human completes is finished |
|  | server/developers/gates/finished-work | Its worktree is gone, and its branch is not |
|  | server/developers/gates/finished-work | Its session ends there |
| approving > is refused when no step of the human’s is open | server/developers/gates/approving | While the agent is on its step, there is nothing to approve |
| requesting changes > goes back to the stage the gate names, as the next cycle, and tells the agent why | server/developers/cycles/asking-for-changes | The work goes back to that stage, as the next cycle |
|  | server/developers/cycles/asking-for-changes | The work says which gate sent it back, and where to |
|  | server/agents/instructions/changes-requested | The agent is told the note, the gate it is from, and the step it is on again |
| requesting changes > leaves the steps of the new cycle still to do | server/developers/progress/when-each-step-was-done | Once changes are asked for, the steps of the new cycle are to begin anew |
| requesting changes > needs a note, and a step that may go back | server/developers/cycles/asking-for-changes | A request with a note of spaces is refused, and the gate stays open |
|  | server/developers/cycles/asking-for-changes | The gate of a step that never goes back takes no request for changes |
| pausing and resuming > pausing frees the place and stops the agent; resuming tells it to carry on | server/developers/pausing/pausing-an-agent | The agent stops, and gives up its place |
|  | server/developers/pausing/pausing-an-agent | An agent that is resumed is told that it was paused, and carries on |
|  | server/maintainers/moves/what-follows-a-move | A pause stops the agent |
|  | server/maintainers/moves/what-follows-a-move | The end of a pause has it told something |
| pausing and resuming > an agent paused while it asks goes back to asking, and is told nothing new | server/developers/pausing/pausing-an-agent | An agent that had asked goes back to asking, and is told nothing new |
| pausing and resuming > a resume queues when the place has gone to other work | server/developers/pausing/pausing-an-agent | Where its place has gone to other work, the work queues |
| pausing and resuming > only an agent that runs can be paused, and only held work resumed | server/developers/pausing/pausing-an-agent | At a gate there is no agent to pause |
|  | server/developers/pausing/pausing-an-agent | Work whose agent is at it cannot be resumed |
| a failure > stops the work with its error and frees the place; a retry tells the agent the error | server/developers/failures/failing-and-retrying | The work says the error, needs the human, and gives up its place |
|  | server/developers/failures/failing-and-retrying | Once it is retried, its agent is told the error, and carries on with its step |
|  | server/developers/failures/failing-and-retrying | Its session tells of both |
| a failure > of an agent that could not be told something has the retry tell it that after all | server/agents/instructions/what-it-could-not-hear | It is told what it was to be told, in place of the error |
| a failure > keeps all that its agent could not be told, in the order in which it was said | server/agents/instructions/what-it-could-not-hear | Several things are told as one, in the order in which they were said |
| a failure > of an agent that was paused before it could be told something has it told once resumed | server/agents/instructions/what-it-could-not-hear | Where the human had paused the work by then, it stays paused, and the agent hears it once it is resumed |
| a failure > is gone on from in another worktree, in place of the agent of the old one | server/developers/failures/where-the-work-goes-on | In a new worktree another agent takes the place of the old one, and is told where the old files are |
| a failure > stays one when there is nowhere to go on: no agent is told a thing, and no place is taken | server/developers/failures/where-the-work-goes-on | With nothing to go on from it stays failed, says why, and can be retried once more |
| a failure > is what becomes of work whose worktree went while the server was stopped | server/developers/failures/failing-and-retrying | Work whose worktree is gone after a restart has failed, and no agent is set to work elsewhere |
| a failure > only failed work can be retried | server/developers/failures/failing-and-retrying | Only failed work can be retried |
| between the agent and the human > a question holds the place until it is answered with one of its options | server/developers/questions/a-question-with-answers | The agent keeps its place while it waits |
|  | server/developers/questions/a-question-with-answers | The human picks one of the answers |
|  | server/developers/questions/a-question-with-answers | The agent hears the answer, and goes on |
|  | server/developers/questions/refused-answers | One that is none of the answers offered |
| between the agent and the human > an answer goes back with what the runtime knows its question by | server/maintainers/moves/what-follows-a-move | An answer goes back with what the runtime of the agent knows its question by |
| between the agent and the human > a message is the answer while the agent asks | server/developers/questions/a-question-with-answers | What the human writes to the agent meanwhile is the answer |
| between the agent and the human > an agent that stops before its step is done waits for a reply, with the last thing it said | server/developers/questions/an-agent-that-stopped | The human is asked with the last thing that it said, and has nothing to pick from |
|  | server/developers/questions/an-agent-that-stopped | A reply sets it to work again, on the same step |
| between the agent and the human > an agent cannot read while a tool call runs, and can again once it ends | server/developers/messages/writing-to-an-agent | While a tool call runs it is queued, and the human is told so |
|  | server/developers/messages/writing-to-an-agent | The agent reads a queued message right after the call, and then it waits no more |
| between the agent and the human > interrupting leaves the work waiting for the human’s next message | server/developers/questions/interrupting-an-agent | The agent stops, and waits for their next message |
| after the server stopped > an agent that was working goes on by itself, and is told that the server restarted | server/developers/restarting/agents-that-were-at-work | An agent that was at work goes on by itself, and is told that T-Flow restarted |
| after the server stopped > an agent in the middle of a command waits for the human, and names the command when resumed | server/developers/restarting/agents-that-were-at-work | The agent that ran it waits for the human, and holds no place |
|  | server/developers/restarting/agents-that-were-at-work | Once it is resumed, the agent is told which command that was |
| after the server stopped > a tool call cut off at a gate holds no message back afterwards | server/developers/restarting/agents-that-were-at-work | What an agent did at a gate, to answer the human, leaves no message waiting |
| after the server stopped > work at a gate is left as it was | server/developers/restarting/agents-that-were-at-work | Work at a gate is as it was, and its agent is told nothing |
| an agent that could not hear something, since its repository had just gone > hears it as its work is taken up again, once and not twice | server/agents/instructions/what-it-could-not-hear | It is told all of it after the word of the restart, and not once more after the next |
|  | server/agents/instructions/what-it-could-not-hear | The next time that T-Flow takes the work up, the agent is not told it again |
| an agent that could not hear something, since its repository had just gone > is not given its step twice, when that was what it could not hear | server/agents/instructions/what-it-could-not-hear | Where its step was what it could not hear, it is told its step once, and not twice |
| an agent that could not hear something, since its repository had just gone > hears it in its turn, when there is no place for it | server/agents/instructions/what-it-could-not-hear | Where there is no place for it, it hears it in its turn |
| an agent that could not hear something, since its repository had just gone > hears it at a gate as well, where its work goes on waiting for the human | server/agents/instructions/what-it-could-not-hear | At a gate it hears it as well, once, and the work goes on waiting for the human |
| an agent that could not hear something, since its repository had just gone > hears it after a Retry, when its worktree is gone too | server/agents/instructions/what-it-could-not-hear | Where its worktree is gone too, it hears it once the human retries the work |
| work that waits at a gate > has its agent told no step, whatever happens to it there | server/agents/instructions/at-a-gate | Whatever happens to the work there, its agent is told nothing, and the gate stays open |
|  | server/developers/pausing/nothing-to-hold-at-a-gate | The human pauses the work: that is refused, and the gate stays open |
|  | server/developers/pausing/nothing-to-hold-at-a-gate | The human resumes the work: that is refused, and the gate stays open |
|  | server/developers/pausing/nothing-to-hold-at-a-gate | The human interrupts the agent: that is refused, and the gate stays open |
|  | server/developers/pausing/nothing-to-hold-at-a-gate | The human retries the work: that is refused, and the gate stays open |
|  | server/developers/pausing/nothing-to-hold-at-a-gate | The human starts the work now: that is refused, and the gate stays open |
| work whose worktree was made anew at a gate > has its old agent let go, and the new one told where it is and that the work waits | server/agents/instructions/at-a-gate | The agent of the old worktree is let go, and the next is told where it is, and that the work waits |
| work whose worktree was made anew at a gate > stays as it is when it is at no gate any more, or its worktree was there | server/agents/instructions/at-a-gate | Work that has left the gate by then stays where it is |
|  | server/agents/instructions/at-a-gate | An agent whose worktree is there is told nothing of it |
| a limit of the plan that is reached > cuts off nothing the agent was told: it carries on with its step once the limit has reset | server/developers/limits/limit-of-the-plan | An agent that was refused carries on with its step once the limit has reset |
| a limit of the plan that is reached > is not taken for open again because an agent that was not refused is still talking | server/developers/limits/limit-of-the-plan | An agent that was not refused may go on talking: that does not mean that the limit has reset |
| a limit of the plan that is reached > is open again as soon as an agent that was refused does something | server/developers/limits/limit-of-the-plan | Once an agent that was refused does something, new work starts again |
| a limit of the plan that is reached > at a gate leaves the gate open, and says that the message was not answered | server/developers/limits/limit-of-the-plan | The gate stays open, and the session says that the message was not answered |
|  | server/developers/limits/limit-of-the-plan | It holds up new work all the same |
| work that is paused while it is queued > is told what it waited to be told once it is resumed, and nothing of the pause | server/developers/pausing/pausing-queued-work | It is held back, and there was no agent of its own to stop |
|  | server/developers/pausing/pausing-queued-work | Once it starts, its agent is told its first step, and nothing of the pause |
| work that is paused while it is queued > goes to the back of the queue when it is resumed and no place is free | server/developers/pausing/pausing-queued-work | Work that is resumed while no place is free goes to the back of the queue |
| work that is paused while it is queued > has no agent to interrupt, and holds no place to give up | server/developers/pausing/pausing-queued-work | It is held back, and there was no agent of its own to stop |
|  | server/developers/pausing/pausing-queued-work | It cannot be paused twice |
| when more agents hold a place than there may be, as when boards come together > work that an agent was on queues, and goes on in its turn as after any restart | server/developers/queue/more-agents-than-places | The older work goes on, and the other waits in the queue |
|  | server/developers/queue/more-agents-than-places | In its turn it goes on as after any restart |
| when more agents hold a place than there may be, as when boards come together > one that waited for a limit of the plan queues too, with what it is told after the limit | server/developers/queue/more-agents-than-places | An agent that waited for a limit of the plan queues too, and is told of the limit in its turn |
| when more agents hold a place than there may be, as when boards come together > a question stays in front of the human | server/developers/queue/more-agents-than-places | Both questions are still open |
| when more agents hold a place than there may be, as when boards come together > an answer waits with the work in the queue, and reaches the agent when its turn comes | server/developers/queue/more-agents-than-places | An answer waits with the work in the queue |
|  | server/developers/queue/more-agents-than-places | The question is answered by then: it takes no second answer |
|  | server/developers/queue/more-agents-than-places | The answer reaches the agent when its turn comes |
| when more agents hold a place than there may be, as when boards come together > an answer to work that was paused, or queues with its question open, is kept with it | server/developers/pausing/an-answer-meanwhile | The human answers an agent that they paused, and resumes it then |
|  | server/developers/pausing/an-answer-meanwhile | The human answers while the work waits in the queue with its question |
| when more agents hold a place than there may be, as when boards come together > a reply waits as well, and is read once there is a place | server/developers/queue/more-agents-than-places | The message is not read yet, and the work queues with it |
|  | server/developers/queue/more-agents-than-places | Its agent reads it when its turn comes, and goes on with it |
| when more agents hold a place than there may be, as when boards come together > an agent that the human started beyond the limit keeps its place, and costs nobody theirs | server/developers/queue/beyond-the-limit | The work starts, and the other goes on |
|  | server/developers/queue/beyond-the-limit | Its agent goes on at once with an answer, in the place that it has |
|  | server/developers/queue/beyond-the-limit | So does the agent that was there before |
|  | server/developers/queue/beyond-the-limit | The place is gone once the human pauses the work, which then queues like any other |

## packages/server/test/work/instructions.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the first instruction of work from a link > is the link, that it is to be read and named, the human’s note, the files and the step | server/agents/instructions/word-for-word | Of work from a link: to read it and name the work, then the note, the files and the step |
| the first instruction of work from a link > is told for a link that came from a board of before, and would not be taken now | server/agents/instructions/word-for-word | Of a link that an earlier version took, and that would not be taken now |
| the first instruction of work from a link > holds no outside text | server/agents/instructions/word-for-word | Of work from a link: to read it and name the work, then the note, the files and the step |
| the first instruction of work described in words > tells the work as the human wrote it, and holds no outside text | server/agents/instructions/word-for-word | Of work that the human described: their own words, then the note and the step |
| the instruction after a restart > tells the link again when the agent had not even started | server/agents/instructions/after-a-restart | An agent that had not even begun is told the work from the start |
| the instruction after a restart > tells an agent that had started its step alone, and holds no outside text | server/agents/instructions/after-a-restart | An agent that had begun is told its step alone |
| the instruction after a restart > of work described in words holds no outside text | server/agents/instructions/after-a-restart | So it is with work that the human described: nothing in it is from outside |
| an instruction that repeats what the agent ran or met > holds outside text when it names the command the agent was cut off in | server/agents/instructions/words-from-outside | The command that a restart cut the agent off in |
| an instruction that repeats what the agent ran or met > holds none when no command is known | server/agents/instructions/words-from-outside | A command that nobody knows any more is not named, so there is nothing to mark |
| an instruction that repeats what the agent ran or met > holds outside text when it tells the error the agent stopped with | server/agents/instructions/words-from-outside | The error that the agent stopped with |
| what an agent is told that takes over from a session that is gone > is all that the first one was told: the work, its files, and the step it is on | server/agents/instructions/taking-over | It is told all that the first one was told: the work, its files, and the step that it is on |
| what an agent is told that takes over from a session that is gone > leads to the link again, and asks for a title only while the work has none | server/agents/instructions/taking-over | Of work from a link it is told to read the link again, and to give the work a title |
|  | server/agents/instructions/taking-over | Work that has its title by then is not to be given another |
| what an agent is told that takes over from a session that is gone > is told at a gate that the work waits for the human there, and nothing of what they do at it | server/agents/instructions/taking-over | At a gate it is told that the work waits for the human, and nothing of what they do there |
| what an agent is told that takes over from a session that is gone > is told no step of work that is on none | server/agents/instructions/taking-over | Of work that is finished it is told no step, and not that the work waits |
| what the human said that could not reach the agent > is told later as the human wrote it: a message, with where its files are | server/agents/instructions/unheard-messages-and-answers | A message is told as the human wrote it, with where its files are |
| what the human said that could not reach the agent > is told with the question that it answers | server/agents/instructions/unheard-messages-and-answers | An answer in the human's own words is told with the question that it answers |
|  | server/agents/instructions/unheard-messages-and-answers | So is an option that the human picked |
| what the human said that could not reach the agent > allows nothing afterwards: a call that was allowed is asked about once more | server/agents/instructions/unheard-messages-and-answers | A permission that comes late allows nothing: the agent has to ask once more |
| an instruction in the words of T-Flow and the human alone holds no outside text | server/agents/instructions/words-from-outside | The next step, where no gate is between |
|  | server/agents/instructions/words-from-outside | The note that the human approved with |
|  | server/agents/instructions/words-from-outside | The changes that the human asked for |
|  | server/agents/instructions/words-from-outside | The end of a pause |
|  | server/agents/instructions/words-from-outside | The end of a limit of the plan |

## packages/server/test/attachments/byte-range.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the range of a file a player asks for > from one byte to another, both counted in | server/developers/attachments/recording-in-parts | A player that asks for the bytes 100 to 199 gets the bytes 100 to 199 |
| the range of a file a player asks for > from a byte to the end, and the last bytes of the file | server/developers/attachments/recording-in-parts | A player that asks for all from the byte 5900 on gets the bytes 5900 to 5999 |
|  | server/developers/attachments/recording-in-parts | A player that asks for the last 500 gets the bytes 5500 to 5999 |
| the range of a file a player asks for > is cut at the end of the file | server/developers/attachments/recording-in-parts | A player that asks for more than there is gets the bytes 5900 to 5999 |
| the range of a file a player asks for > cannot be met when it starts past the end | server/developers/attachments/recording-in-parts | One that asks for a part past the end gets none |
| the range of a file a player asks for > is none when no range is asked for, or one this does not read | server/developers/attachments/recording-in-parts | One that asks for no part gets the whole recording |
|  | server/developers/attachments/recording-in-parts | One that asks for several parts at once gets the whole recording |
| the range of a file a player asks for > says what it carries, for the answer | server/developers/attachments/recording-in-parts | A player that asks for the bytes 100 to 199 gets the bytes 100 to 199 |

## packages/server/test/attachments/file-store.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a file attached to work > is there for the agents of its repository, and in the folder of no other | server/agents/attachments/files-an-agent-may-read | A file is in the folder of its repository's agents, and not in that of another's |
| a file attached to work > takes no more room for that: it is the same file | server/agents/attachments/files-an-agent-may-read | It takes no room twice, and is for the developer's own account alone |
| a file attached to work > is gone in both places once it is thrown away | server/agents/attachments/files-an-agent-may-read | It is gone from both places once it is thrown away |

## packages/web/test/stores/timeline/work-timeline.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a timeline says where the work stands > while the agent works | web/developers/timeline/how-it-is-drawn | Of work that is working at "Implement", it says where that is |
| a timeline says where the work stands > at a gate, when the agent asks, and when it failed | web/developers/timeline/how-it-is-drawn | Of work that is waiting at "Review the tests", it says where that is |
|  | web/developers/timeline/how-it-is-drawn | Of work that is asking at "Implement", it says where that is |
|  | web/developers/timeline/how-it-is-drawn | Of work that is failed at "Write the plan", it says where that is |
| a timeline says where the work stands > when the work is done, and which cycle it is from the second on | web/developers/timeline/how-it-is-drawn | Of finished work it says that all stages are done |
|  | web/developers/timeline/how-it-is-drawn | From the gate that sent the work back, to the stage that it went back to |
| a node for every step > says the step, who does it, its state and how long | web/developers/timeline/how-it-is-drawn | Each step says who does it, how far it is, and how long that took |
| a node for every step > draws each as its doer’s shape, in its state | web/developers/timeline/how-it-is-drawn | A step of the agent's is a circle and one of the human's a diamond, each drawn as far as it is |
| a node for every step > a step of the human’s own that is done is Done, not Approved | web/developers/timeline/how-it-is-drawn | A step of the human's own is done and not approved, since there was nothing to judge |
| a node for every step > takes the shape of any flow | web/developers/timeline/how-it-is-drawn | A flow of another shape is drawn in that shape |
| after changes were requested > the timeline says where the work was sent back from and to | web/developers/timeline/how-it-is-drawn | From the gate that sent the work back, to the stage that it went back to |
| after changes were requested > the gate that sent it back says so, and the steps between are marked | web/developers/timeline/how-it-is-drawn | From the gate that sent the work back, to the stage that it went back to |
| after changes were requested > work that was never sent back has no such mark | web/developers/timeline/how-it-is-drawn | Of work that was never sent back there is no such mark |
| the timeline of a flow by itself > names the flow and each step, with no state | web/developers/timeline/how-it-is-drawn | A flow by itself, as the Flows view has it, says nothing of any progress |
