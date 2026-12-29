# How T-Flow runs a Claude agent

Which scenario covers each test of these twenty-one files: what Claude Code sends and how it is read, what an
agent may do, its turns, usage and models, and the agents of T-Flow together. A test that several scenarios
cover has a row for each.

## packages/server/test/agents/claude/claude-agent.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what a Claude agent is told > is marked as composed when it holds outside text, so that nothing in it is acted on | server/agents/instructions/typed-or-composed | An instruction with words from outside in it is sent as composed |
| what a Claude agent is told > is left as typed when it is T-Flow’s own instruction | server/agents/instructions/typed-or-composed | An instruction in T-Flow's own words is sent as typed |
| what a Claude agent is told > is left as typed when the human typed it: a message, and an answer that came late | server/agents/instructions/typed-or-composed | A message of the human's |
|  | server/agents/instructions/typed-or-composed | An answer that comes when the agent no longer waits for it |
| what a Claude agent is told > is marked by itself: what the human types after an issue is left as typed | server/agents/instructions/typed-or-composed | What they type after an issue is sent as typed, and the issue is still not |
| an agent that is picked up, when Claude Code does not have its session > says so in a result: begins a new one, and is told the work before all else | server/agents/sessions/no-session-to-go-on-from | When Claude Code says in the result of a turn that it has no such session, a new one begins |
| an agent that is picked up, when Claude Code does not have its session > says so on its way out: begins a new one, and is told the work before all else | server/agents/sessions/no-session-to-go-on-from | When Claude Code says in the last words of a process that it has no such session, a new one begins |
| an agent that is picked up, when Claude Code does not have its session > is told nothing by itself when it was stopped meanwhile, and all of it with the next word | server/agents/sessions/no-session-to-go-on-from | An agent that was stopped meanwhile begins nothing by itself |
|  | server/agents/sessions/no-session-to-go-on-from | What it is told next begins the new session, with all that it has not read yet |
| an agent that is picked up, when Claude Code does not have its session > fails when there is no new one either, said in a result: it does not begin over and over | server/agents/sessions/no-session-to-go-on-from | When Claude Code says the same of the new session, in the result of a turn, the agent has failed |
| an agent that is picked up, when Claude Code does not have its session > fails when there is no new one either, said on its way out: it does not begin over and over | server/agents/sessions/no-session-to-go-on-from | When Claude Code says the same of the new session, in the last words of a process, the agent has failed |
| an agent that is picked up, when Claude Code does not have its session > begins nothing once T-Flow has ended it, though it is told only then that there is none | server/agents/sessions/no-session-to-go-on-from | It learns only once it is ended that it has no session |
| an agent whose process ends before it has done anything > hears all of it again when it is new, in a session of another name | server/agents/sessions/a-process-that-ends | A new agent hears again all that no process answered to |
|  | server/agents/sessions/a-process-that-ends | Each process of an agent that never answered begins a new session |
| an agent whose process ends before it has done anything > hears its work and the message again when it had just begun anew | server/agents/sessions/a-process-that-ends | An agent that had just begun anew hears its work again as well |
| an agent whose process ends before it has done anything > hears it again when it was picked up, and goes on from the session it had | server/agents/sessions/a-process-that-ends | An agent that was picked up goes on from the session it had, and hears it again there |
| an agent whose process ends before it has done anything > hears nothing twice once it has answered: its session has that | server/agents/sessions/a-process-that-ends | Once it has answered it hears nothing twice: its session has that |
|  | server/agents/sessions/a-process-that-ends | An agent that has answered goes on from the session that it began |

## packages/server/test/agents/claude/claude-launch.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the plugins, skills and agents of an agent of T-Flow’s > are the developer’s own and the project’s: T-Flow adds none | server/agents/starting/what-an-agent-starts-with | An agent has the skills, agents and plugins of the developer and the project, and none of T-Flow's |
| the model Claude Code is started with > is the one of the agent’s work | server/developers/models/the-model-of-an-agent | A new agent |
| the model Claude Code is started with > is the same when an earlier session is picked up | server/developers/models/the-model-of-an-agent | An agent that is picked up from an earlier session |
| the model Claude Code is started with > is left to Claude Code when nobody named one | server/developers/models/the-model-of-an-agent | With none named, the choice is left to Claude Code |
| what Claude is told of heavy commands > is which they are and how many may run at once, so that it expects to wait | server/agents/starting/what-an-agent-starts-with | It is told which commands are heavy, and how many may run at once, so that it expects to wait |

## packages/server/test/agents/claude/context-gauge.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| how full an agent’s context is > is told in the middle of a turn, and not more than every fifteen seconds | server/developers/usage/how-full-the-context-is | It is shown in the middle of a turn already |
|  | server/developers/usage/how-full-the-context-is | It is not asked for again within fifteen seconds |
|  | server/developers/usage/how-full-the-context-is | It is asked for again after fifteen seconds |
| how full an agent’s context is > is always told at the end of a turn | server/developers/usage/how-full-the-context-is | It is always shown at the end of a turn, however soon that comes |
| how full an agent’s context is > is told only when it has moved | server/developers/usage/how-full-the-context-is | It is told once while it has not moved |
| how full an agent’s context is > stands as it was when the process has ended | server/developers/usage/how-full-the-context-is | It stands as it was when Claude Code cannot say, as when the process has just ended |

## packages/server/test/agents/claude/failure-words.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a model this account cannot use: says each place it may have been named | server/developers/failures/when-claude-cannot-go-on | The account cannot use the model: each place is named where somebody may have asked for it |

## packages/server/test/agents/claude/message-reader.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a whole turn of a real agent > is told in the order it happened | server/maintainers/claude/a-turn-read | T-Flow takes this out of it, in this order |
| a whole turn of a real agent > says which model Claude Code runs with | server/maintainers/claude/a-turn-read | T-Flow takes this out of it, in this order |
|  | server/developers/models/the-model-of-an-agent | Claude Code says it as a turn begins |
| a whole turn of a real agent > shows a command by what was run, and how it ended | server/developers/sessions/what-a-claude-agent-does | A command says its exit code, and what it printed |
| a whole turn of a real agent > keeps the model’s thinking, with how long it took | server/maintainers/claude/a-turn-read | T-Flow takes this out of it, in this order |
|  | server/developers/sessions/what-a-claude-agent-does | The time runs from the last thing that Claude Code told |
| a whole turn of a real agent > does not show T-Flow’s own tool as a tool call, but says the call was made | server/maintainers/claude/a-turn-read | The call that hands over is not shown as a call, but T-Flow knows that it was made |
|  | server/developers/sessions/what-a-claude-agent-does | The call by which it hands its step over is no line: T-Flow shows the handoff itself |
| a whole turn of a real agent > ends with what the process has spent in all, every token the model read counted | server/maintainers/claude/a-turn-read | At the end every token that the model read counts, those that came from a cache too |
| a whole turn of a real agent > counts each request to the model as it is heard of, before the turn ends | server/maintainers/claude/a-turn-read | What a request to the model spent is known before the turn ends |
| what a tool call tells > an edit carries its diff, and counts the lines it added and took away | server/developers/sessions/what-a-claude-agent-does | An edit counts the lines that it added and took away, and shows them |
| what a tool call tells > a command that fails says so, with its exit code | server/developers/sessions/what-a-claude-agent-does | A command that failed says so |
| what a tool call tells > a call made inside a subagent points at the call that started it | server/developers/sessions/what-a-claude-agent-does | A call that a subagent made is under the one that started the subagent |
| what a tool call tells > the task tools are told as the todo list, not as tool calls | server/developers/sessions/what-a-claude-agent-does | A task that the agent sets itself is on its todo list, and no call |
|  | server/developers/sessions/what-a-claude-agent-does | Once the agent begins on a task, the list says so |
| when Claude Code goes over to another model by itself > says which model the agent runs with from then on | server/developers/models/the-model-of-an-agent | It says so when it goes over to another model by itself |
| when Claude Code goes over to another model by itself > says nothing when only a subagent did: the agent’s own model stays | server/developers/models/the-model-of-an-agent | The model of the agent stays when only a subagent went over to another |
| a turn that goes wrong > ends with what a person can do about it, and names the messages it read | server/developers/failures/when-claude-cannot-go-on | Claude is not signed in |
|  | server/developers/sessions/when-an-agent-has-stopped | While it has yet to read something, it goes on to that |
| a turn that goes wrong > does not pass Claude Code’s own error text off as something the agent said | server/developers/failures/when-claude-cannot-go-on | What Claude Code prints of the error is not shown as something that the agent said |
| a turn that Claude refuses since a limit of the plan is reached > ends with which limit it is, and when it resets | server/developers/limits/which-limit-is-reached | The limit that it names before the refusal is the one that T-Flow says |
|  | server/developers/limits/which-limit-is-reached | So is the one that it names after the refusal |
| a turn that Claude refuses since a limit of the plan is reached > calls the limit that Claude Code names seven_day: weekly | server/developers/limits/which-limit-is-reached | What Claude Code calls "seven_day" is the weekly limit |
| a turn that Claude refuses since a limit of the plan is reached > calls the limit that Claude Code names seven_day_opus: weekly | server/developers/limits/which-limit-is-reached | What Claude Code calls "seven_day_opus" is the weekly limit |
| a turn that Claude refuses since a limit of the plan is reached > calls the limit that Claude Code names overage: null | server/developers/limits/which-limit-is-reached | What Claude Code calls "overage" is a limit that has no name |
| a turn that Claude refuses since a limit of the plan is reached > still says that a limit is reached when Claude Code tells nothing of it | server/developers/limits/which-limit-is-reached | When Claude Code says nothing of the limit, T-Flow still knows that one is reached |
| a turn that Claude refuses since a limit of the plan is reached > is not taken for one that ends well while a limit only runs low | server/developers/limits/which-limit-is-reached | A limit that only runs low stops nobody: the turn ends as any other |
| what the agent left running in the background is counted, without what is Claude Code’s own | server/developers/sessions/waiting-for-its-own-command | The end of its turn is no news while its command runs |
|  | server/developers/sessions/waiting-for-its-own-command | What Claude Code itself runs in the background is nothing that an agent waits for |

## packages/server/test/agents/claude/model-list.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the models Claude Code offers > are each listed once, by exact id: the entry for the default is not a model of its own | server/developers/models/models-to-pick-from | Each is there once, with its short name if it has one, and the default is no model of its own |
| the models Claude Code offers > keep the short name of the newest of each kind, and an older one has none | server/developers/models/models-to-pick-from | Each is there once, with its short name if it has one, and the default is no model of its own |
| the default > is the account’s, when Claude Code’s settings name no model | server/developers/models/models-to-pick-from | The account's own, when the settings of Claude Code name none |
| the default > is the one Claude Code’s settings name, by its exact id | server/developers/models/models-to-pick-from | The one that its settings name, by its exact id |
| the default > is as it is written, when the settings name one that is not listed | server/developers/models/models-to-pick-from | The one that its settings name, as they name it when it is not listed |
| the default > is not known when Claude Code offered nothing and its settings name none | server/developers/models/models-to-pick-from | It is not known when Claude Code offers nothing and its settings name none |

## packages/server/test/agents/claude/permissions.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| T-Flow’s own tools > never ask, whatever the setting | server/developers/permissions/what-runs-unasked | Under "auto", T-Flow's own tools run unasked, such as the one to hand over with |
|  | server/developers/permissions/what-runs-unasked | Under "accept-edits", T-Flow's own tools run unasked, such as the one to hand over with |
|  | server/developers/permissions/what-runs-unasked | Under "ask", T-Flow's own tools run unasked, such as the one to hand over with |
| under accept-edits > an edit to a file of the worktree runs unasked | server/developers/permissions/what-runs-unasked | An edit to a file of its worktree |
| under accept-edits > an edit outside the worktree, or to git’s own files in it, asks | server/developers/permissions/what-runs-unasked | The human is asked about a change to a file outside of it |
|  | server/developers/permissions/what-runs-unasked | The human is asked about a change to one of git's own files |
| under accept-edits > a command asks the human, naming what would run and what for | server/developers/permissions/what-runs-unasked | The human is asked about a command, and reads what would run and what for |
| under auto > Claude Code runs in its own auto mode, with a person to answer what it cannot check | server/developers/permissions/what-runs-unasked | Under "auto" it checks each call, and lets through what is safe |
|  | server/developers/permissions/what-runs-unasked | Under "auto", a call that it cannot check is put to T-Flow, and not just refused |
| under auto > a call that auto mode could not decide is put to the human | server/developers/permissions/what-runs-unasked | Under "auto", a command |
| under auto > an edit is auto mode’s to decide, so one that reaches T-Flow is asked about too | server/developers/permissions/what-runs-unasked | Under "auto", an edit to a file of its worktree |
| under ask > an edit to a file of the worktree asks too | server/developers/permissions/what-runs-unasked | Under "ask", an edit to a file of its worktree |
| the human’s answer to a permission > Allow once lets the call run as it was made | server/developers/permissions/what-an-answer-allows | "Allow once" lets it run |
| the human’s answer to a permission > Deny, or words of their own, turn the call down with what they said | server/developers/permissions/what-an-answer-allows | "Deny" does not |
|  | server/developers/permissions/what-an-answer-allows | Words of their own do not either, and the agent is told them |
| the human’s answer to a permission > never comes when the turn is cut short: the call is turned down | server/developers/permissions/what-an-answer-allows | It does not run when the turn of the agent is cut short, as when the human pauses it |
| what a permission tells the human > is what a write would write, beside its path | server/developers/permissions/the-whole-call | A new file is shown by its path, with what would be in it |
| what a permission tells the human > is why Claude Code asks, and the path that made it ask, when it says so | server/developers/permissions/the-whole-call | The reason, and the path that made it ask |
| what a permission tells the human > is no reason when Claude Code gives none | server/developers/permissions/the-whole-call | No reason, when it gives none |
| a permission allowed once after a restart > reaches nobody who waits, and lets the same call through once | server/developers/permissions/what-an-answer-allows | The agent is told that it may make the same call again |
|  | server/developers/permissions/what-an-answer-allows | When it makes that call again, the call runs unasked |
|  | server/developers/permissions/what-an-answer-allows | Once it has run, the human is asked about the same call as about any other |
| a permission allowed once after a restart > is of that call alone: a write to the same path with other content is asked about | server/developers/permissions/what-an-answer-allows | One that would write something else into that file is another call |
| a permission allowed once after a restart > is of everything the call was made with, and of its tool | server/developers/permissions/what-an-answer-allows | The same command with one field more, such as to run it outside of the sandbox, is another call |
|  | server/developers/permissions/what-an-answer-allows | Another tool that is sent the same is another call |
| a permission allowed once after a restart > knows the call again when its fields come in another order | server/developers/permissions/what-an-answer-allows | A call with the same fields in another order is the same call |
| a permission allowed once after a restart > is none when the human denied it | server/developers/permissions/what-an-answer-allows | A call that the human denied is asked about again |
| a question of the model’s own > is put to the human with its options, and answered with their pick | server/developers/permissions/what-runs-unasked | Under "auto", a question of the agent's own reaches the human, and goes back with their pick |
|  | server/developers/permissions/what-runs-unasked | Under "accept-edits", a question of the agent's own reaches the human, and goes back with their pick |
|  | server/developers/permissions/what-runs-unasked | Under "ask", a question of the agent's own reaches the human, and goes back with their pick |
|  | server/developers/permissions/what-runs-unasked | Under "bypass", a question of the agent's own reaches the human, and goes back with their pick |

## packages/server/test/agents/claude/plan-follower.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the limits of the plan > are told as soon as they are read, when T-Flow starts | server/developers/usage/how-often-the-plan-is-asked-about | The limits are shown as soon as Claude Code has answered |
| the limits of the plan > are asked of an agent that runs, every two minutes | server/developers/usage/how-often-the-plan-is-asked-about | While an agent runs, its process is asked every two minutes |
| the limits of the plan > are read only every ten minutes while no agent runs | server/developers/usage/how-often-the-plan-is-asked-about | While no agent runs, a process is started to ask it every ten minutes |
| the limits of the plan > stand when one answer does not come, and are not known after a second | server/developers/usage/how-often-the-plan-is-asked-about | After one, the limits stand as they were |
|  | server/developers/usage/how-often-the-plan-is-asked-about | After a second they are not known, which the log says once, however long that lasts |
| the limits of the plan > are known again once an answer comes | server/developers/usage/how-often-the-plan-is-asked-about | They are shown again once an answer comes |
| the limits of the plan > do not wait for ever on a process that never answers | server/developers/usage/how-often-the-plan-is-asked-about | A process that never answers is not waited for: T-Flow asks again after it gave up on it |
| the limits of the plan > are neither asked for nor told once T-Flow stops | server/developers/usage/how-often-the-plan-is-asked-about | Once T-Flow stops, it neither asks nor shows an answer that was on its way |

## packages/server/test/agents/claude/plan-limits.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the limits Claude Code tells of > are the five hours and the week, each with how much is used and when it resets | server/developers/usage/how-much-of-the-plan-is-used | As Claude Code answered it for a real account |
| the limits Claude Code tells of > are none when the account has no plan, as with an API key | server/developers/usage/how-much-of-the-plan-is-used | An account with no plan: an API key |
| the limits Claude Code tells of > leave out one that the account does not have | server/developers/usage/how-much-of-the-plan-is-used | The account does not have one of them |
| the limits Claude Code tells of > leave out one whose use is not known | server/developers/usage/how-much-of-the-plan-is-used | Claude Code does not know how much of one is used |
| the limits Claude Code tells of > may have no time to reset, before anything is used | server/developers/usage/how-much-of-the-plan-is-used | Before anything of a limit is used, there is no time at which it resets |
| the limits Claude Code tells of > are none when Claude Code answers with nothing at all | server/developers/usage/how-much-of-the-plan-is-used | Nothing at all |
| the limits Claude Code tells of > are none when Claude Code answers with a limit that is not a number | server/developers/usage/how-much-of-the-plan-is-used | A limit that is not a number |
| the limits Claude Code tells of > are none when Claude Code answers with another shape altogether | server/developers/usage/how-much-of-the-plan-is-used | Another shape altogether |

## packages/server/test/agents/claude/report-line.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what an agent reports > is reported one thing after the other, in the order it was added | server/maintainers/claude/order-of-reports | A quick report waits for a slow one that came before it |
| what an agent reports > goes on after a report that failed | server/maintainers/claude/order-of-reports | A report that is refused does not hold up the next one |
| what an agent reports > puts what a tool call led to after the account of that call, though the call came first | server/maintainers/claude/order-of-reports | A handover waits until all that the agent said before it is taken in |
| what an agent reports > reports at once what a call led to, when the account has come to the call already | server/maintainers/claude/order-of-reports | A handover does not wait where T-Flow has read the message that tells of the call already |

## packages/server/test/agents/claude/session-reference.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what T-Flow stores of a Claude agent > reads back as it was written: the session, and the counts Claude Code may have kept | server/maintainers/claude/what-is-stored-of-an-agent | It reads the session and the counts as they were written |
| what T-Flow stores of a Claude agent > is not read from the reference of another runtime: its agent begins anew | server/maintainers/claude/what-is-stored-of-an-agent | From what an agent of another kind left, a puppet the agent begins anew |
|  | server/maintainers/claude/what-is-stored-of-an-agent | From a session whose name is none of Claude Code's the agent begins anew |

## packages/server/test/agents/claude/tool-lines.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what a person reads of a call before they allow it > a command is shown as it is written, with what the agent says it is for | server/developers/permissions/the-whole-call | A command is shown as it is written, with what the agent says it is for |
| what a person reads of a call before they allow it > a command is shown by its command, whatever else it is called with, and that is told too | server/developers/permissions/the-whole-call | A field that says something else than the command does not hide it |
| what a person reads of a call before they allow it > a write is shown by its path, with what would be written | server/developers/permissions/the-whole-call | A new file is shown by its path, with what would be in it |
| what a person reads of a call before they allow it > a write that would empty its file says so: it adds a text with nothing in it | server/developers/permissions/the-whole-call | One that would empty its file says so: it puts in a text with nothing in it |
| what a person reads of a call before they allow it > an edit is shown by its path, with what it takes out, what it puts in, and where | server/developers/permissions/the-whole-call | An edit is shown by its path, with what it takes out and what it puts in |
| what a person reads of a call before they allow it > an edit that takes nothing out only adds | server/developers/permissions/the-whole-call | An edit that takes nothing out only puts in |
| what a person reads of a call before they allow it > a change to a notebook is shown by its path, with the new source and which cell | server/developers/permissions/the-whole-call | A change to a notebook is shown by its path, with the new source and which cell it is |
| what a person reads of a call before they allow it > a tool T-Flow does not know is shown with its whole input, a path in it or not | server/developers/permissions/the-whole-call | All that a tool it does not know was called with, a path in it or not |
| what a person reads of a call before they allow it > a tool it knows, called with something else than it takes, is shown with its whole input | server/developers/permissions/the-whole-call | A field of a tool it knows that holds something else than it should |
|  | server/developers/permissions/the-whole-call | A tool it knows that was called without the field it is shown by |
| what a person reads of a call before they allow it > what a line leaves out of any other tool’s input is told below it | server/developers/permissions/the-whole-call | Any other tool that it knows is shown by one field, and the rest: WebFetch |
|  | server/developers/permissions/the-whole-call | Any other tool that it knows is shown by one field, and the rest: Skill |
|  | server/developers/permissions/the-whole-call | Any other tool that it knows is shown by one field, and the rest: Agent |
| a long text a call would write > is cut to its first 20,000 characters, with how many more there are | server/developers/permissions/long-texts | A text of 20,345 characters |
| a long text a call would write > is cut by itself: a long text taken out does not push the one put in out of sight | server/developers/permissions/long-texts | What an edit takes out does not push what it puts in out of sight |
| a long text a call would write > is never cut out of a command, or out of a tool T-Flow does not know | server/developers/permissions/long-texts | However long it is, a command is shown to its end |
|  | server/developers/permissions/long-texts | However long it is, what a tool it does not know is sent is shown to its end |
| the line a session shows of a call > is a command, for Bash, and never a path that came with it | server/developers/sessions/what-a-claude-agent-does | A command, and no path that came with it |
| the line a session shows of a call > is a path for the tools that read or change a file | server/developers/sessions/what-a-claude-agent-does | The path of a file that it reads |
|  | server/developers/sessions/what-a-claude-agent-does | The path of a file that it edits |
|  | server/developers/sessions/what-a-claude-agent-does | The path of a file that it writes |
| the line a session shows of a call > is all it was called with, for a tool T-Flow does not know | server/developers/sessions/what-a-claude-agent-does | All that a tool T-Flow does not know gets |

## packages/server/test/agents/claude/turns.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| when a turn of the agent’s ends > the agent rests, once it has read all it was told | server/developers/sessions/when-an-agent-has-stopped | Once that turn ends, the agent has stopped |
| when a turn of the agent’s ends > the agent goes on, when it was told more that the turn did not read | server/developers/sessions/when-an-agent-has-stopped | While it has yet to read something, it goes on to that |
|  | server/developers/sessions/when-an-agent-has-stopped | Once it has read that too, it has stopped |
| when a turn of the agent’s ends > it is no news when T-Flow itself cut the turn short, and the turn after is told again | server/developers/sessions/when-an-agent-has-stopped | Claude Code is asked to end the turn, and T-Flow is told nothing when it does |
|  | server/developers/sessions/when-an-agent-has-stopped | The turn after that is as any other |
| when a turn of the agent’s ends > the agent waits, while something it started runs in the background | server/developers/sessions/waiting-for-its-own-command | The end of its turn is no news while its command runs |
| when a turn of the agent’s ends > a turn cut short while more was told still goes on to it | server/developers/sessions/when-an-agent-has-stopped | An agent that was told more meanwhile goes on to that, and stops after it |
| when a turn of the agent’s begins > it was told something, as T-Flow knows | server/developers/sessions/when-an-agent-has-stopped | The turn that it was asked for is no news while it runs |
| when a turn of the agent’s begins > it woke by itself, once what it waited for had ended | server/developers/sessions/waiting-for-its-own-command | It goes on by itself once Claude Code wakes it, and stops as any other |
| when a turn of the agent’s begins > it is held when T-Flow stopped it while it waited, and the end of that turn is no news | server/developers/sessions/waiting-for-its-own-command | When Claude Code wakes it all the same, its turn is ended again, and is no news |
| when a turn of the agent’s begins > it is held no longer once it was told something | server/developers/sessions/waiting-for-its-own-command | Once it was told something, it may go on by itself again |

## packages/server/test/agents/claude/usage-meter.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what a new agent’s work has cost > counts the tokens of each request while the turn runs, and its cost once the turn ends | server/developers/usage/what-claude-spent | While the turn runs |
|  | server/developers/usage/what-claude-spent | Once it has ended |
| what a new agent’s work has cost > counts a request once, however often it is heard of | server/developers/usage/what-claude-spent | A request that Claude Code tells of again counts once, as it was told last |
| what a new agent’s work has cost > goes on from turn to turn by the process’s own running count | server/developers/usage/what-claude-spent | Claude Code counts on from turn to turn, so its count is not added to the one before |
| what the work has cost after its agent was picked up again > adds only what is new, when the process before ended cleanly and its count was kept | server/developers/usage/what-claude-spent | The new process goes on from the last one: the process before ended well |
| what the work has cost after its agent was picked up again > adds only what is new, when the process before was killed and the older count stands | server/developers/usage/what-claude-spent | The new process goes on from the one before it: that process was killed |
| what the work has cost after its agent was picked up again > adds only what is new, when Claude Code kept nothing of the session and counts from nothing | server/developers/usage/what-claude-spent | The new process goes on from nothing: Claude Code kept none of them |
| what the work has cost after its agent was picked up again > tells a long first turn on an older count from a short one on the newer | server/developers/usage/what-claude-spent | A long first turn on the older count is not taken for a short one on the last |
| the counts Claude Code may keep of a session when its process is gone > are none but nothing, for a new agent that has ended no turn | server/maintainers/claude/what-is-stored-of-an-agent | Of a new agent that has ended no turn there are none |
| the counts Claude Code may keep of a session when its process is gone > are the count the process began with, and the one it has come to | server/maintainers/claude/what-is-stored-of-an-agent | The one that the process began with, and the one that it has come to |
| the counts Claude Code may keep of a session when its process is gone > hold the tokens of a turn that has not ended, which a clean end saves, without its cost | server/maintainers/claude/what-is-stored-of-an-agent | The tokens of a turn that has not ended are in it, and its dollars are not known yet |
| the counts Claude Code may keep of a session when its process is gone > let the next process count a turn that was cut off once: its tokens then, its cost now | server/developers/usage/what-claude-spent | Its tokens count while it runs, and its dollars with the first turn after it |

## packages/server/test/agents/claude/wake-watch.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an agent that waits for what it left running > is said to have stopped after half an hour, and not before | server/developers/sessions/waiting-for-its-own-command | While its command still runs: nothing is said for almost half an hour |
|  | server/developers/sessions/waiting-for-its-own-command | While its command still runs: after half an hour it has stopped |
| an agent that waits for what it left running > is said to have stopped when nothing runs any more and it does not wake | server/developers/sessions/waiting-for-its-own-command | Once its command has ended: Claude Code gets a moment to wake it |
|  | server/developers/sessions/waiting-for-its-own-command | Once its command has ended: after ten seconds it has stopped |
| an agent that waits for what it left running > is no longer watched once it woke | server/developers/sessions/waiting-for-its-own-command | One that Claude Code woke is at work, however long that takes |
| an agent that is at work is not watched, whatever of its own ends | server/developers/sessions/waiting-for-its-own-command | One whose turn still runs is at work too, whatever of its own has ended |

## packages/server/test/agents/agent-pool.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an agent that finished the last step > is ended without waiting for it, since it waits in its own handoff | server/maintainers/agents/ending-an-agent | T-Flow goes on with other agents while one takes for ever to end |
| an agent that finished the last step > is told of in the log when it cannot be ended | server/maintainers/agents/ending-an-agent | The log tells of an agent that cannot be ended |
| an agent that has nowhere to work > is not started, and what it was to be told is told back | server/agents/instructions/an-agent-that-cannot-be-reached | An instruction comes back as it was |
|  | server/agents/instructions/an-agent-that-cannot-be-reached | A message comes back as words of the human |
| an agent that has nowhere to work > has an answer told back with its question | server/agents/instructions/an-agent-that-cannot-be-reached | An answer comes back with the question that it answers |
| an agent that has nowhere to work > is told nothing of an order to stop: there is nothing in it to tell | server/agents/instructions/an-agent-that-cannot-be-reached | An order to stop has nothing in it that could come back |
| an agent whose repository goes at the moment it is told something > has not failed: what it could not hear is kept for when it is taken up again | server/agents/instructions/an-agent-that-cannot-be-reached | T-Flow finds that out only when it is about to start the agent |
| an agent whose repository goes at the moment it is told something > is not even looked for when that was known before | server/agents/instructions/an-agent-that-cannot-be-reached | Once T-Flow knows it, a message comes back at once |
|  | server/agents/instructions/an-agent-that-cannot-be-reached | So does an instruction |
| an agent whose worktree was deleted while it was here > is let go, and told nothing in a folder that is not there | server/agents/instructions/an-agent-that-cannot-be-reached | It is to go on after somebody deleted its worktree |
| an agent that turns out to have no session, long after it was picked up > is introduced to its work as that stands then | server/agents/sessions/no-session-to-go-on-from | An agent that was picked up long ago is told the step that its work is on now |

## packages/server/test/agents/agent-reports.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an agent that stops with an error > has failed, where its repository is there | server/developers/failures/a-disk-that-was-unplugged | Where the repository is there, the work has failed |
| an agent that stops with an error > has not, where its disk was unplugged: its work goes on once that is back | server/developers/failures/a-disk-that-was-unplugged | Where the disk was unplugged, it has not |
|  | server/developers/failures/a-disk-that-was-unplugged | The agent goes on once the disk is back |
| an agent that stops with an error > is told once its disk is back what it could not be told before | server/developers/failures/a-disk-that-was-unplugged | What the agent could not be told, since its disk was unplugged, it is told once that is back |

## packages/server/test/moves/follow-through.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what a move leaves to be done > starts no agent where the repository is not there, and still ends one | server/agents/instructions/an-agent-that-cannot-be-reached | Where the repository is not there, its agent is still ended, and what it was to be told is put off |
| what a move leaves to be done > has what an agent could not be told put off, and not dropped | server/agents/instructions/an-agent-that-cannot-be-reached | Where the repository is not there, its agent is still ended, and what it was to be told is put off |
| what a move leaves to be done > is done in each repository by itself: one that hangs keeps nobody else waiting | server/maintainers/system/what-hangs | The agents of the others are told at once, and the human waits for five seconds at most |

## packages/server/test/trust/trusted-runtime.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a runtime in a repository that is not trusted > starts no agent and picks none up, whoever asks | server/maintainers/trust/the-last-door | No agent is started |
|  | server/maintainers/trust/the-last-door | No agent from before is picked up |
| a runtime in a repository that is not trusted > has nothing written: Claude is not asked | server/maintainers/trust/the-last-door | Claude is not asked to write a flow |
| a runtime in a repository that is not trusted > says whether agents could run, and with which models | server/maintainers/trust/the-last-door | T-Flow can still say whether agents could run, and with which models |
| a runtime in a repository that is not trusted > starts them once the repository is trusted | server/maintainers/trust/the-last-door | An agent is started |

## packages/server/test/system/child-process-commands.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a program T-Flow runs > is ended when it takes too long, and has failed: nobody waits on for it | server/maintainers/system/what-hangs | One that takes too long is ended, and has failed |
| a program T-Flow runs > that is not installed is told from one whose folder is gone | server/maintainers/system/programs-that-cannot-run | A program that is not installed did not run |
|  | server/maintainers/system/programs-that-cannot-run | A program whose folder is gone ran, and failed |

## packages/server/test/cli/threads.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| disks that do not answer leave T-Flow able to read the files on the others | server/maintainers/system/what-hangs | A program that has its threads as T-Flow has reads a file while twelve reads hang |
