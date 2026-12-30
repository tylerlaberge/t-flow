# Pausing, the queue, limits, heavy commands, models, usage and restarting

Which scenario covers each test of these nineteen files. Each row of a test's table counts as a test. A test
that several scenarios cover has a row for each.

## e2e/test/api/control.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| pausing > stops the agent until it is resumed | server/developers/pausing/pausing-an-agent | The agent stops, and gives up its place |
|  | server/developers/pausing/where-a-pause-leaves-the-work | The work stays on its step, which is marked as paused, and needs nothing of the human |
| pausing > stops the tool call that was running | server/developers/pausing/where-a-pause-leaves-the-work | What the agent was running is cut off |
| pausing > marks its step as paused, and says so on the live line | server/developers/pausing/where-a-pause-leaves-the-work | The work stays on its step, which is marked as paused, and needs nothing of the human |
| pausing > an agent that is asking can be paused too, and keeps its question | server/developers/pausing/pausing-an-agent | An agent that had asked goes back to asking, and is told nothing new |
| pausing > is refused for work whose agent is not running | server/developers/pausing/pausing-an-agent | At a gate there is no agent to pause |
| resuming > sets the agent to work again on the step it was on | server/developers/pausing/where-a-pause-leaves-the-work | Once resumed, its agent is told one thing more, and is on the same step |
| resuming > is refused for work that is neither paused nor interrupted | server/developers/pausing/pausing-an-agent | Work whose agent is at it cannot be resumed |
| resuming > both are marked in the transcript | server/developers/pausing/where-a-pause-leaves-the-work | The session tells of the pause, and of its end |
| pausing work that is queued > takes it out of the queue until it is resumed, and the next moves up | server/developers/pausing/leaving-the-queue | The work behind it moves up |
| pausing work that is queued > lets it begin as it would have, once it is resumed and an agent is free | server/developers/pausing/leaving-the-queue | It stays paused though a place comes free |
|  | server/developers/pausing/leaving-the-queue | Resumed while a place is free, it begins as it would have |
| pausing every agent at once > pauses each that works, and each that asks, where it was | server/developers/pausing/all-agents-at-once | Those at work and those that ask are paused, each on the step where it was |
| pausing every agent at once > leaves the rest as it is: gates, failures, finished work | server/developers/pausing/all-agents-at-once | Work at a gate, work that failed and work that is done stay just as they were |
| pausing every agent at once > is no mode: work that is added after it, or approved, starts as always | server/developers/pausing/all-agents-at-once | Work that is approved after it goes on with its next step |
|  | server/developers/pausing/all-agents-at-once | Work that is added after it starts |
| pausing every agent at once > reaches the agents of every repository, and leaves work on hold as it is | server/developers/pausing/all-agents-at-once | Those of another repository are paused with the rest |
|  | server/developers/pausing/all-agents-at-once | Work on hold is left as it is, since its repository is not there |
|  | server/developers/pausing/resuming-all-agents | The work of every repository on the board is resumed |
| pausing every agent at once > holds after a restart | server/developers/pausing/all-agents-at-once | All of it is still paused after T-Flow crashed |
| pausing every agent at once > while work is queued > pauses that too: none starts in the place that came free | server/developers/pausing/all-agents-at-once | Work that is queued is paused too, and does not start in the place that comes free |
| resuming all that is paused > sets each agent going where it was, and one that asked asks again | server/developers/pausing/resuming-all-agents | Each agent goes on where it was, and one that had asked asks again |
| resuming all that is paused > takes in what was paused by hand before | server/developers/pausing/resuming-all-agents | What the human had paused by hand is resumed too |
| resuming all that is paused > changes nothing when nothing is paused | server/developers/pausing/resuming-all-agents | Nothing changes when nothing is paused |
| resuming all that is paused > with fewer places than work > gives the places to the oldest, and the rest wait in the queue | server/developers/pausing/resuming-all-agents | Where there are fewer places than work, the oldest gets one, and the rest queues in its order |
| interrupting > stops what the agent is doing and waits for the human’s next message | server/developers/pausing/interrupting-a-command | Its command is cut off, and the work waits for the human on the same step |
| interrupting > stops the tool call that was running, and marks the moment | server/developers/pausing/interrupting-a-command | Its command is cut off, and the work waits for the human on the same step |
| interrupting > the next message sets the agent to work again | server/developers/pausing/interrupting-a-command | Their next message sets it to work again on that step |
| interrupting > is refused when the agent is not working | server/developers/pausing/nothing-to-hold-at-a-gate | The human interrupts the agent: that is refused, and the gate stays open |
| a failure > stops the work and says why | server/developers/failures/where-a-failure-leaves-the-work | Its step is marked as failed, and the work says the error and needs the human |
| a failure > is marked in the transcript with the error | server/developers/failures/where-a-failure-leaves-the-work | The session ends with the error |
| a failure > retrying sets the agent to work again on the same step | server/developers/failures/where-a-failure-leaves-the-work | Once retried, its agent is told one thing more, and is on the same step |
|  | server/developers/failures/failing-and-retrying | Its session tells of both |
| a failure > only failed work can be retried | server/developers/failures/failing-and-retrying | Only failed work can be retried |
| removing work > takes it off the list for good | server/developers/discarding/discarding-work | It is off the board, and the rest stays |
| removing work > stops its agent | server/developers/discarding/discarding-work | Its agent is gone |
| removing work > discards its worktree, and a branch nothing was committed on | server/developers/discarding/discarding-work | Its worktree is deleted, and so is its branch when nothing was committed on it |
| removing work > keeps a branch that has commits, so no committed work is lost | server/developers/discarding/discarding-work | A branch that has commits is kept, so that nothing which was committed is lost |
| removing work > works at any point: at a gate, while asking, when done | server/developers/discarding/discarding-work | It can be discarded at a gate, while its agent asks, and when it is done |
| removing work > is refused for work that does not exist | server/developers/discarding/discarding-work | Work that does not exist cannot be discarded |

## e2e/test/api/queue.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work added while every agent is busy > waits in the queue, on its first step | server/developers/queue/behind-the-limit | It waits on its first step, says what it waits for, and needs nothing of the human |
| work added while every agent is busy > is told nothing until it starts | server/developers/queue/work-that-waits | Its agent is told nothing until it starts |
| work added while every agent is busy > takes its place behind the work queued before it | server/developers/queue/behind-the-limit | Work that is added later waits behind it |
| work added while every agent is busy > says on its live line what it waits for | server/developers/queue/behind-the-limit | It waits on its first step, says what it waits for, and needs nothing of the human |
| work added while every agent is busy > the project counts the running and the queued | server/developers/queue/behind-the-limit | It waits on its first step, says what it waits for, and needs nothing of the human |
| a place comes free > when an agent reaches a gate: the first in the queue starts, and is told its step | server/developers/queue/behind-the-limit | A place comes free since an agent reached a gate |
| a place comes free > when an agent is paused | server/developers/queue/behind-the-limit | A place comes free since the human paused an agent |
| a place comes free > when an agent fails | server/developers/queue/behind-the-limit | A place comes free since an agent failed |
| a place comes free > when work is removed | server/developers/queue/behind-the-limit | A place comes free since the human discarded work |
| a place comes free > but not when an agent asks a question: it holds its place while it waits | server/developers/queue/behind-the-limit | None comes free when an agent asks: it keeps its place while it waits for the answer |
| work that needs an agent again > an approval waits in the queue when no agent is free | server/developers/queue/back-in-the-queue | It is first in the queue |
| work that needs an agent again > and starts its next step when a place comes free | server/developers/queue/back-in-the-queue | It starts that step once a place comes free, and its agent is told it |
| work that needs an agent again > a resume waits in the queue the same way | server/developers/queue/back-in-the-queue | Work that is resumed |
| work that needs an agent again > a retry waits in the queue the same way | server/developers/queue/back-in-the-queue | Work that is retried |
| starting queued work now > runs it at once, over the limit | server/developers/queue/starting-work-now | Its agent starts at once with its step, as one more than the limit |
| starting queued work now > moves the work behind it up the queue | server/developers/queue/starting-work-now | The work behind it moves up |
| starting queued work now > while over the limit, a freed place is not given away | server/developers/queue/starting-work-now | While there are more agents than the limit, a place that comes free is not given away |
| starting queued work now > is refused for work that is not queued | server/developers/queue/starting-work-now | Work whose agent is at it already cannot be started |

## e2e/test/api/places.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an answer to work that is not running > that you paused is kept: the work stays paused, and goes on with the answer once resumed | server/developers/queue/places-that-come-free | An answer to work that the human paused takes no place from the work that has it by now |
|  | server/developers/queue/places-that-come-free | Once resumed, that work queues with its answer |
|  | server/developers/queue/places-that-come-free | It goes on with the answer when its turn comes |
| an answer to work that is not running > that waits for a place with its question open is kept too, and it goes on in its turn | server/developers/pausing/an-answer-meanwhile | The human answers while the work waits in the queue with its question |
| a place that comes free because a repository went away > goes to the work that waited, though nobody does anything | server/developers/queue/places-that-come-free | A place is free too once the repository of the work that had it has gone |

## e2e/test/api/limit-reached.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an agent that reaches a limit of the Claude plan > waits for the limit to reset: its work has not failed, and needs nothing of the human | server/developers/limits/an-agent-that-waits | The work is still being worked on, says what it waits for, and needs nothing of the human |
| an agent that reaches a limit of the Claude plan > says so when it is the weekly limit | server/developers/limits/an-agent-that-waits | It says so when it is the weekly limit |
| an agent that reaches a limit of the Claude plan > says when it tries again, if Claude did not say when the limit resets | server/developers/limits/an-agent-that-waits | It says when its agent tries again, if Claude did not say when the limit resets |
| an agent that reaches a limit of the Claude plan > goes on by itself once the limit has reset, and is told why it had stopped | server/developers/limits/limit-of-the-plan | An agent that was refused carries on with its step once the limit has reset |
| an agent that reaches a limit of the Claude plan > has both moments marked in its transcript | server/developers/limits/an-agent-that-waits | Its session marks when the limit was reached, and when it has reset |
| an agent that reaches a limit of the Claude plan > stays paused if the human paused it meanwhile | server/developers/limits/an-agent-that-waits | Work that the human paused meanwhile stays paused, while the other goes on |
| while a limit is reached > the agents that wait keep their places, and the queue stands still | server/developers/limits/no-other-agent-starts | The agents that wait for the reset keep their places, and the queue stands still |
| while a limit is reached > new work waits too, though a place is free | server/developers/limits/no-other-agent-starts | New work queues, though there is a place |
| while a limit is reached > approved work waits too, on its next step | server/developers/limits/no-other-agent-starts | Approved work queues too, on its next step |
| while a limit is reached > a place that comes free is not given away | server/developers/limits/no-other-agent-starts | A place that comes free is not given away |
| once the limit has reset > every agent that waited goes on, before queued work starts | server/developers/limits/once-a-limit-has-reset | The agents that waited go on, and queued work still waits for a place |
| once the limit has reset > queued work starts by itself where a place is free | server/developers/limits/once-a-limit-has-reset | Queued work starts where a place is free, and its agent is told its step |
| a human who does not want to wait, having bought more > sends an agent a message, and it tries again at once | server/developers/limits/going-on-before-the-reset | An agent that they write to tries again at once |
| a human who does not want to wait, having bought more > and when that agent gets through, everything else goes on too | server/developers/limits/going-on-before-the-reset | When that agent gets through, the queued work starts too |
| a human who does not want to wait, having bought more > when Claude refuses it again, it waits again and nothing else starts | server/developers/limits/going-on-before-the-reset | When Claude refuses it again, it waits again, and nothing else starts |
| a human who does not want to wait, having bought more > or starts queued work now | server/developers/limits/going-on-before-the-reset | Queued work that they start now starts, limit or not |
| when T-Flow is stopped and started again > before the limit has reset, everything waits as it did | server/developers/limits/once-a-limit-has-reset | Before the reset everything waits as it did, and no agent is told anything |
| when T-Flow is stopped and started again > after the limit has reset, everything goes on by itself | server/developers/limits/once-a-limit-has-reset | After the reset everything goes on by itself |

## e2e/test/api/heavy-commands.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a heavy command > runs at once while there is room | server/developers/heavy-commands/taking-turns | A heavy command runs at once while there is room |
| a heavy command > waits for its turn while another agent’s runs | server/developers/heavy-commands/taking-turns | It waits while that of another agent runs |
| a heavy command > starts by itself when the one before it ends | server/developers/heavy-commands/taking-turns | It starts by itself when the one before it ends |
| a heavy command > takes its turn in the order it was asked for | server/developers/heavy-commands/taking-turns | They take their turns in the order in which they asked |
| a heavy command > gives the agent its output and its exit code, as if it had run directly | server/agents/heavy-commands/what-an-agent-reads | The agent reads its output and its exit code |
| a heavy command > says that it waits, to the agent that reads its output | server/agents/heavy-commands/what-an-agent-reads | Only while it waits, the agent reads that it does |
|  | server/agents/heavy-commands/what-an-agent-reads | That it waits is no part of its output, which an agent may keep or hand on |
| however an agent starts a heavy command > left running in the background, it keeps its place until it ends | server/developers/heavy-commands/which-commands-are-heavy | Left running in the background, it keeps its place until it ends |
| however an agent starts a heavy command > from a script of its own, it waits too | server/developers/heavy-commands/which-commands-are-heavy | From a script of the agent's own it waits too |
| however an agent starts a heavy command > one that starts another is one command, and does not wait for itself | server/developers/heavy-commands/which-commands-are-heavy | One that starts another is one command, and does not wait for itself |
| the words of a heavy command > reach the program as the agent wrote them | server/developers/heavy-commands/which-commands-are-heavy | Its words reach the program as the agent wrote them |
| the words of a heavy command > when the settings name two of one program > are matched against both | server/developers/heavy-commands/which-commands-are-heavy | Where the settings name two of one program, both are heavy |
| with room for two > two agents run theirs side by side, and a third waits | server/developers/heavy-commands/taking-turns | Those of two agents run side by side, and that of a third waits |
| with room for two > one agent runs one at a time, and another agent’s goes before its second | server/developers/heavy-commands/taking-turns | That of another agent goes before the second of an agent whose first still runs |
| a place is free again > when the command is killed | server/developers/heavy-commands/taking-turns | The command is killed |
| a place is free again > when an agent gives up on one that waits: the next in line moves up | server/developers/heavy-commands/taking-turns | An agent gives up one that waits, which is counted no more |
|  | server/developers/heavy-commands/taking-turns | The next in line then goes in its place |
| which commands are heavy > one that the settings do not name runs at once, whatever else runs | server/developers/heavy-commands/which-commands-are-heavy | One that the settings do not name runs at once, whatever else runs |
| which commands are heavy > when the settings name a program alone > everything it does is heavy | server/developers/heavy-commands/which-commands-are-heavy | Where the settings name a program alone, all that it does is heavy |
| which commands are heavy > when the settings name none > nothing waits, and there is no limit to tell of | server/developers/heavy-commands/which-commands-are-heavy | Where the settings name none, nothing waits, and there is nothing to count |
| what a piece of work says of its heavy commands > is each one, and whether it runs or waits | server/developers/heavy-commands/what-is-said-of-them | Each command is there, with whether it runs or waits |
| what a piece of work says of its heavy commands > is on its live line while one waits | server/developers/heavy-commands/what-is-said-of-them | It says what it waits for, and how many run |
|  | server/developers/heavy-commands/what-is-said-of-them | It says the tool call again once the command has its turn |
| what a piece of work says of its heavy commands > is announced as it changes | server/developers/heavy-commands/what-is-said-of-them | The app is told as a command starts |
| when the server goes > a command that runs goes on to its end | server/developers/heavy-commands/when-t-flow-goes | A command that runs goes on to its end |
| when the server goes > one that waits ends without having run, so that they do not all start at once | server/developers/heavy-commands/when-t-flow-goes | One that waits ends without having run, and says so |
| the settings > are printed with the others | server/developers/heavy-commands/settings | They are printed with the other settings |
| the settings > allow two at once when they name commands and no limit | server/developers/heavy-commands/settings | Two may run at once when the settings name commands and no limit |
| the settings > are refused with a limit of none, and the problem is named | server/developers/heavy-commands/settings | They are refused with a limit of none, and the problem is named |
| the settings > are refused with a limit and no commands, and the problem is named | server/developers/heavy-commands/settings | They are refused with a limit and no commands, and the problem is named |
| the settings > are refused with an empty command, and the problem is named | server/developers/heavy-commands/settings | They are refused with an empty command, and the problem is named |
| the settings > are refused with a path in place of a program, and the problem is named | server/developers/heavy-commands/settings | They are refused with a path in place of a program, and the problem is named |

## e2e/test/api/models.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the models there are to pick from > are the ones Claude Code offers, each by its exact id, its short name and its name | server/developers/models/naming-a-model | T-Flow offers those of Claude Code, each by its exact id, its name, and its short name if it has one |
| the models there are to pick from > come with the default: the one Claude Code picks by itself | server/developers/models/naming-a-model | The one that Claude Code picks by itself |
| the models there are to pick from > when the settings name a model > that one is the default | server/developers/models/naming-a-model | The one of the settings, if they name one |
| work added with no model named > runs with the one Claude Code picks, and says that nobody asked for it | server/developers/models/the-nearest-one-wins | Nobody named one: Claude Code picks |
| work added with a model > runs with that model | server/developers/models/the-nearest-one-wins | The human picked one |
| work added with a model > can name it by its short name | server/developers/models/naming-a-model | By its short name |
| work added with a model > changes the model of no other work: two agents run with two models at once | server/developers/models/naming-a-model | Two agents run with two models at once |
| work added with a model > keeps it for every step, after a gate and after a request for changes | server/developers/models/an-agent-keeps-its-model | At every step, and when the work is sent back |
| work added with a model > still says which model did the work once it is done | server/developers/models/an-agent-keeps-its-model | Finished work still says which model did it |
| a model that cannot be a model’s name > is refused when it is empty, and nothing is added | server/developers/models/naming-a-model | Spaces alone |
| a model that cannot be a model’s name > is refused when it holds a space | server/developers/models/naming-a-model | Several words |
| a model that is not on the list > is passed on as it is written: Claude Code may know more than it lists | server/developers/models/naming-a-model | By a name that is not offered: Claude Code may know more than it lists |
| a flow that names a model > says so, and one that names none says that | server/developers/models/a-model-for-a-flow | T-Flow says of each flow which model it names, or that it names none |
| a flow that names a model > has its work run with it | server/developers/models/the-nearest-one-wins | Its flow names one |
| a flow that names a model > gives way to a model picked for the work | server/developers/models/the-nearest-one-wins | The human picked another than its flow names |
| a flow that names a model > changes nothing for work already added when the file changes | server/developers/models/a-model-for-a-flow | Once the flow names another, new work runs with that, and the work before it keeps its own |
| a flow that names a model > makes the file invalid when the name is left empty, and the problem says where | server/developers/models/a-model-for-a-flow | A name that is left empty makes the file invalid, and the problem says where |
| settings that name a model > are used for work when neither it nor its flow names one | server/developers/models/the-nearest-one-wins | Neither the work nor its flow names one |
| settings that name a model > give way to a model picked for the work | server/developers/models/the-nearest-one-wins | The human picked another |
| settings and a flow that both name a model > give the work its flow’s | server/developers/models/the-nearest-one-wins | Its flow names another |
| the model an agent runs with > is what the agent says, even when another was asked for | server/developers/models/an-agent-keeps-its-model | The work says which model really runs, even when another was named |
| queued work > says which model was asked for, and that none runs yet | server/developers/models/an-agent-keeps-its-model | While it waits, no model runs yet |
| queued work > runs with that model once an agent is free | server/developers/models/an-agent-keeps-its-model | It starts with that model when a place comes free |
| after the server is killed and started again > an agent goes on with the model picked for its work | server/developers/models/an-agent-keeps-its-model | The model that the human picked |
| after the server is killed and started again > on a flow that names a model > an agent goes on with the model of its flow | server/developers/models/an-agent-keeps-its-model | The model that its flow names |

## e2e/test/api/usage.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the limits of the Claude plan > are part of the project: how much of each is used, and when it resets | server/developers/usage/limits-on-the-board | It has how much of each limit is used, and when that resets |
| the limits of the Claude plan > are announced when they move | server/developers/usage/limits-on-the-board | The app is told as soon as it moves |
| the limits of the Claude plan > are not there without a plan, as with an API key | server/developers/usage/limits-on-the-board | Without a plan, as with an API key, it has nothing of one |
| the limits of the Claude plan > can be known one without the other | server/developers/usage/limits-on-the-board | One limit is there without the other |
| the context of an agent > is what the agent last said: the tokens in it, and how many fit | server/developers/usage/the-context-of-each-agent | The work says what the agent said last, and how many tokens fit |
| the context of an agent > is each agent’s own | server/developers/usage/the-context-of-each-agent | What one agent says is nothing to the work of another |
| the context of an agent > is still known at a gate, and after a restart | server/developers/usage/the-context-of-each-agent | It is still known at a gate, and after a restart |

## e2e/test/api/restart.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| after the server is killed and started again > work waiting at a gate is still there, with what was handed over | server/developers/restarting/gates-after-a-crash | The gate is open as it was, after a crash |
| after the server is killed and started again > a gate that was open can be approved, and the work goes on | server/developers/restarting/gates-after-a-crash | The human approves it, and the agent goes on with the next step |
| after the server is killed and started again > an agent that was working picks its step up again by itself | server/developers/restarting/agents-after-a-crash | An agent that was at work goes on with its step by itself, after a crash |
| after the server is killed and started again > and is told that the server restarted, and which step it was on | server/developers/restarting/agents-after-a-crash | It is told that T-Flow restarted, and which step it is on |
| after the server is killed and started again > the restart is marked in the transcript | server/developers/restarting/agents-after-a-crash | Its session is whole, and then marks the restart |
| after the server is killed and started again > the transcript is whole: nothing written before the crash is lost | server/developers/restarting/agents-after-a-crash | Its session is whole, and then marks the restart |
| an agent that was in the middle of a command > waits for the human: the command is not run again unasked | server/developers/restarting/commands-cut-off | The work waits for the human on its step, after a crash |
| an agent that was in the middle of a command > its command is shown as cut off | server/developers/restarting/commands-cut-off | The session shows the command as cut off |
| an agent that was in the middle of a command > goes on once the human resumes it | server/developers/restarting/commands-cut-off | The agent goes on once the human resumes the work, and is told which command that was |
| an agent that was in the middle of a command > holds no place among the running agents while it waits | server/developers/restarting/commands-cut-off | The work waits for the human on its step, after a crash |
| what else survives > a question still waits for its answer, and can be answered | server/developers/restarting/what-else-survives-a-crash | A question is still open |
|  | server/developers/restarting/what-else-survives-a-crash | It can be answered then, and the agent goes on |
| what else survives > paused work stays paused, and failed work stays failed with its error | server/developers/restarting/what-else-survives-a-crash | Work that had stopped stays as it was, paused or failed |
| what else survives > finished work stays finished | server/developers/restarting/what-was-taken-over | Work that was finished stays finished |
| what else survives > a message that was queued is still queued, and is read in its turn | server/developers/restarting/what-else-survives-a-crash | It is there after the crash |
|  | server/developers/restarting/what-else-survives-a-crash | The agent reads it when it goes on |
| what else survives > the cycle, the history and every handoff | server/developers/restarting/what-else-survives-a-crash | Its cycle, its history and every handoff |
| what else survives > attachments, bytes and all | server/developers/restarting/what-else-survives-a-crash | Its files, every byte of them |
| what else survives > each piece of work keeps its worktree and its branch | server/developers/restarting/what-else-survives-a-crash | Its worktree and its branch |
| the queue, after a restart > keeps its order | server/developers/restarting/what-was-taken-over | Agents that were at work come back before queued work starts, which keeps its order |
| the queue, after a restart > agents that were working come back before queued work starts | server/developers/restarting/what-was-taken-over | Agents that were at work come back before queued work starts, which keeps its order |
| what the project says it restored > how many agents it resumed, how many wait on the human, how many gates are open | server/developers/restarting/what-was-taken-over | It says how many agents it resumed, how many wait for the human, and how many gates are open |
| what the project says it restored > nothing, on a first start | server/developers/restarting/what-was-taken-over | It says nothing of that on a first start |
| what the project says it restored > nothing, when there was no work to restore | server/developers/restarting/what-was-taken-over | It says nothing of that when there was no work |
| after a clean stop and start > work is restored just as after a crash | server/developers/restarting/gates-after-a-crash | The gate is open as it was, after a clean stop |
|  | server/developers/restarting/agents-after-a-crash | An agent that was at work goes on with its step by itself, after a clean stop |
| after a clean stop and start > a clean stop cuts a running command off as a crash does | server/developers/restarting/commands-cut-off | The work waits for the human on its step, after a clean stop |

## e2e/test/ui/heavy-commands.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| heavy commands, on the board > the status bar counts the ones that run and the ones that wait | web/developers/heavy-commands/on-the-board | While none runs it says how many may |
|  | web/developers/heavy-commands/on-the-board | One that runs is counted |
|  | web/developers/heavy-commands/on-the-board | One that waits is counted too |
|  | web/developers/heavy-commands/on-the-board | It waits no more once the first has ended |
| heavy commands, on the board > the row of an agent whose command waits says so | web/developers/heavy-commands/on-the-board | The row of an agent whose command waits says what it waits for |

## e2e/test/ui/limit-reached.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a limit that is reached, on the board > the rows say what they wait for, and nothing needs the human | web/developers/limits/a-limit-on-the-board | The rows say what they wait for, and nothing waits on the human |
| a limit that is reached, on the board > the row moves on by itself when the limit resets | web/developers/limits/a-limit-on-the-board | The row moves on by itself once the limit has reset |
| a limit that is reached, in the session of an agent > is marked when it is reached, and when it has reset | web/developers/limits/a-limit-on-the-board | The session marks when the limit was reached, and when it has reset |

## e2e/test/ui/models.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| picking a model for new work > the form lists every model by name, after the default, which is picked | web/developers/models/picking-a-model | Every model is listed by its name, after the default, which is picked |
| picking a model for new work > the work runs with the model that was picked | web/developers/models/picking-a-model | The work runs with the model that they picked |
| picking a model for new work > left alone, the form asks for no model | web/developers/models/picking-a-model | Left alone, the form asks for no model |
| picking a model for new work > a pick is for one piece of work: the form opens on the default the next time | web/developers/models/picking-a-model | The next time the form has the default again |
| picking a model, on a flow that names one > the first line is the flow’s model | web/developers/models/picking-a-model | The first line follows the flow that is picked |
| picking a model, on a flow that names one > a model picked in its place is the one the work runs with | web/developers/models/picking-a-model | The work runs with a model that is picked in the place of the flow's |
| picking a model, on a flow that names one > the first line is the default again when the flow is changed back | web/developers/models/picking-a-model | It is the default again on a flow that names none |
| picking a model, on a flow that names one > a model picked by hand stays picked when the flow is changed | web/developers/models/picking-a-model | A model that is picked by hand stays picked when the flow is changed |
| picking a model, when the settings name one > that one is the default | web/developers/models/picking-a-model | The settings name the default |
| picking a model, when Claude Code did not say which there are > there is only the default, unnamed, and work can still be started | web/developers/models/picking-a-model | Claude Code did not say which models there are: work can be started all the same |
| the model on the board > each row names the one its agent runs with | web/developers/models/the-model-of-work | The row names the model that its agent runs with |
| the model on the board > follows the agent to another model, without a reload | web/developers/models/the-model-of-work | It follows the agent to another model while the page is open |
| the model on the board > a model that is not on the list goes by its id | web/developers/models/the-model-of-work | A model that is not on the list goes by its id |
| the model on the board, for queued work > is the one it will start with | web/developers/models/the-model-of-work | Queued work names the one that it will start with |
| the model in the work’s Details > says when Claude Code picked it | web/developers/models/the-model-of-work | Nobody did, so Claude Code picked |
| the model in the work’s Details > says when it was picked for the work | web/developers/models/the-model-of-work | The human picked it for this work |
| the model in the work’s Details > says when the agent runs with another than was asked for | web/developers/models/the-model-of-work | The agent runs with another than was asked for |
| the model in the work’s Details, when the flow names one > says that it did | web/developers/models/the-model-of-work | The flow names it |
| the model in the work’s Details, when the settings name one > says that they did | web/developers/models/the-model-of-work | The settings name it |
| the Flows view > says which model a flow names, and nothing of one for a flow that names none | web/developers/models/the-model-of-work | Of one that names none it says nothing |

## e2e/test/ui/usage.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the limits of the Claude plan, in the status bar > say how much of the five hours and of the week is used, and when each resets | web/developers/usage/limits-in-the-status-bar | Each limit has how much of it is used, and when it resets |
| the limits of the Claude plan, in the status bar > move by themselves while the page is open | web/developers/usage/limits-in-the-status-bar | They move by themselves while the page is open |
| the limits of the Claude plan, in the status bar > are there on a piece of work and on the flows too | web/developers/usage/limits-in-the-status-bar | On the page of a piece of work |
|  | web/developers/usage/limits-in-the-status-bar | On the flows |
| the limits of the Claude plan, in the status bar > warn from three quarters on that a limit runs low | web/developers/usage/limits-in-the-status-bar | From three quarters on a limit runs low |
| the limits of the Claude plan, in the status bar > say so when a limit is reached | web/developers/usage/limits-in-the-status-bar | A limit that is reached says so in place of how much is used |
| the limits of the Claude plan, in the status bar > show one alone when Claude knows only that one | web/developers/usage/limits-in-the-status-bar | One limit is there alone when Claude knows only that one |
| the limits of the Claude plan, in the status bar > go when there is no plan any more, as with an API key | web/developers/usage/limits-in-the-status-bar | Both go when there is no plan any more, as with an API key |
| the limits of the Claude plan, in the status bar > are not shown while the link is lost, since they may have moved | web/developers/usage/limits-in-the-status-bar | Neither is shown while the link to T-Flow is lost, since they may have moved |
| the limits of the Claude plan, in the status bar > in a narrow window > both still fit | web/developers/usage/limits-in-the-status-bar | Both fit in a narrow window |
| the context of an agent, on its work > is in the header: how full it is | web/developers/usage/how-full-the-context-is | The head of the page says how much of it is full |
| the context of an agent, on its work > moves by itself, and falls when the agent makes room | web/developers/usage/how-full-the-context-is | It moves by itself, and falls when the agent makes room |
| the context of an agent, on its work > is in Details in tokens too | web/developers/usage/how-full-the-context-is | The details say it in tokens too |
| the context of an agent, on its work > is not known until the agent has said it | web/developers/usage/how-full-the-context-is | Until the agent has said it, it is not known |

## packages/server/test/limits/hold-watch.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| watching a hold > says that it is over when it is, and not before | server/developers/limits/how-long-a-limit-holds | Not before the moment |
|  | server/developers/limits/how-long-a-limit-holds | At the very moment |
| watching a hold > says so at once when it was over before the server started | server/developers/limits/how-long-a-limit-holds | At once, when the limit had reset before T-Flow started |
| watching a hold > notices within a minute when the computer slept through the reset | server/developers/limits/how-long-a-limit-holds | Within a minute after the computer woke, when it slept through that moment |
| watching a hold > says so again every minute until the hold is gone | server/developers/limits/how-long-a-limit-holds | Again every minute while the agents do not go on |
|  | server/developers/limits/how-long-a-limit-holds | No more once they went on |

## packages/server/test/limits/plan-hold.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| how long a reached limit holds the agents up > until it resets | server/developers/limits/how-long-a-limit-holds | The limit resets later |
| how long a reached limit holds the agents up > for fifteen minutes when nobody can say when it resets | server/developers/limits/how-long-a-limit-holds | Claude does not say when it resets, so the agents try again after 15 minutes |
| how long a reached limit holds the agents up > for one more minute when it should have reset already, as when two clocks differ | server/developers/limits/how-long-a-limit-holds | It should have reset already, as when two clocks differ, so the agents try again after a minute |
| how long a reached limit holds the agents up > is over at that very moment, and not before | server/developers/limits/how-long-a-limit-holds | The limit resets later |
| when another agent is refused too > what it was told last counts: the weekly limit, say | server/developers/limits/how-long-a-limit-holds | The other is told of the weekly limit |
| when another agent is refused too > but one that was told nothing does not undo what is known | server/developers/limits/how-long-a-limit-holds | The other is told nothing: what is known already stands |
|  | server/developers/limits/how-long-a-limit-holds | The other is told nothing once the first limit has reset: that one counts no more |

## packages/server/test/heavy/heavy-programs.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a program that stands in for a real one > lets through what is not heavy, with its arguments untouched | server/agents/heavy-commands/programs-with-heavy-commands | What is not heavy runs at once, with every word just as the agent wrote it |
| a program that stands in for a real one > takes only whole words for a match | server/agents/heavy-commands/programs-with-heavy-commands | A command that only begins with the same letters is not heavy |
| a program that stands in for a real one > says that a program is not there as the shell does | server/agents/heavy-commands/programs-with-heavy-commands | Of a program that is not there, the agent is told as by any shell |
| a program that stands in for a real one > lets a command through that runs inside a turn | server/agents/heavy-commands/programs-with-heavy-commands | A heavy command inside of another runs at once |
| a program that stands in for a real one > begins outside any turn, though the server was started inside one | server/agents/heavy-commands/programs-with-heavy-commands | An agent's command is no part of the one that T-Flow was started by |

## packages/server/test/heavy/heavy-turns.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the turns of heavy commands > are free again once, however often a command says that it left | server/maintainers/heavy-commands/whose-turn-it-is | A command that is said to have ended twice frees one place, and not two |
| the turns of heavy commands > are handed out no more once the server stops, though a place comes free | server/maintainers/heavy-commands/whose-turn-it-is | Once T-Flow is about to stop, a place that comes free is given to nobody |
| the turns of heavy commands > are told of with every piece of work that has a heavy command, as each moves | server/maintainers/heavy-commands/work-whose-commands-move | One asks for its turn, then another, and then the first has ended |

## packages/server/test/models/model-name.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an alias names a model: opus | server/developers/models/names-of-models | A short name names a model |
| an alias with a longer context names a model: opus[1m] | server/developers/models/names-of-models | One with a longer context names a model |
| an id names a model: claude-opus-5-6 | server/developers/models/names-of-models | An exact id names a model |
| a cloud provider’s own names a model: us.anthropic.claude-opus-5-6-v1:0 | server/developers/models/names-of-models | One of a cloud provider's own names a model |
| the spaces around a name are dropped | server/developers/models/names-of-models | Spaces around a name are no part of it |
| nothing does not: "" | server/developers/models/names-of-models | Nothing at all names none |
| two words does not: "the fast one" | server/developers/models/names-of-models | Several words names none |
| something that begins like an option of a command does not: "--dangerously-skip-permissions" | server/developers/models/names-of-models | What begins like an option of a command names none |

## packages/web/test/stores/models/model-reading.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work that was finished before T-Flow kept models > has no model to name: the default of today may not be what did it | web/developers/models/what-a-model-is-called | Finished work of which no model was kept names none: today's default may not have done it |
| work whose agent has not said its model yet > is named by the one it will be started with | web/developers/models/what-a-model-is-called | The one that was named |
|  | web/developers/models/what-a-model-is-called | Or else the default |
| a model asked for by its short name > is the one that runs when the name comes to it | web/developers/models/what-a-model-is-called | It means the model that runs |
| a model asked for by its short name > is told apart from the one that runs, while the work goes on | web/developers/models/what-a-model-is-called | It means another by now, while the work goes on |
| a model asked for by its short name > is not held against finished work: the name may have meant that model then | web/developers/models/what-a-model-is-called | That is not held against finished work: the name may have meant that model then |
| before the server has said which models there are > a model goes by its id, and nothing is said of another being asked for | web/developers/models/what-a-model-is-called | The model goes by its id, and nothing is said of another |

## packages/web/test/stores/project/limit-reading.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a limit of the plan > says when it resets in hours, and in days past the first | web/developers/usage/how-a-limit-reads | One that resets in \<hours> hours says "\<words>" |
| a limit of the plan > says nothing of a reset that is not known, or that has passed | web/developers/usage/how-a-limit-reads | It is not known when the limit resets |
|  | web/developers/usage/how-a-limit-reads | The moment has passed |
| a limit of the plan > is reached only at the whole of it | web/developers/usage/how-a-limit-reads | Just before, it still says how much is used |
|  | web/developers/usage/how-a-limit-reads | At the whole of it |
