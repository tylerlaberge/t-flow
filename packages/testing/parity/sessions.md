# Sessions, messages, questions and permissions

Which scenario covers each test of these thirteen files: the session of an agent and how the app shows it,
the stream of events, what the human writes to an agent, what an agent asks, and text from outside. Each
row of a test's table counts as a test. A test that several scenarios cover has a row for each.
`npm run parity` checks that nothing here is missing or misspelled.

## e2e/test/api/session.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| how a session opens > with the adding of the work, the first step, and what the agent was told | server/developers/sessions/what-a-session-keeps | It opens with the adding of the work, its first step, and what the agent was told |
| how a session opens > entries are numbered in the order they were written | server/developers/sessions/what-a-session-keeps | Its lines are numbered in the order in which they were written |
| how a session opens > a session of unknown work is not found | server/developers/sessions/reading-from-a-line-on | Work that does not exist has no session |
| what the agent does > what it says is kept, in order | server/developers/sessions/what-a-session-keeps | What the agent says is kept, in order |
| what the agent does > a tool call is running from its start until it finishes | server/developers/sessions/what-a-session-keeps | It is running from its start |
|  | server/developers/sessions/what-a-session-keeps | When it ends, the same line says how, and what the call printed |
| what the agent does > a tool call that fails says so | server/developers/sessions/what-a-session-keeps | A call that fails says so |
| what the agent does > an edit carries its diff | server/developers/sessions/what-a-session-keeps | An edit carries its diff |
| what the agent does > a call made inside a subagent points at the call that started it | server/developers/sessions/what-a-session-keeps | A call that a subagent makes leads to the call that started the subagent |
| what the agent does > thinking is kept with how long it took | server/developers/sessions/what-a-session-keeps | What it thinks is kept, with how long that took |
| what the agent does > the todo list is kept each time the agent rewrites it | server/developers/sessions/what-a-session-keeps | Its todo list is kept each time that it writes it anew |
| what the agent does > its handoff appears where it was made | server/developers/sessions/what-a-session-keeps | What it hands over stands where it handed it over, and leads to it |
| where an entry belongs > each entry carries the cycle, the stage and the step it was written in | server/developers/sessions/where-a-line-belongs | A line has the cycle, the stage and the step that the work was on |
| where an entry belongs > an approval and the step it starts are marked, with the human’s note | server/developers/sessions/where-a-line-belongs | An approval is marked with the note of the human, and then the step that it starts |
| where an entry belongs > a request for changes is marked, and the entries after it are of the next cycle | server/developers/sessions/where-a-line-belongs | A request for changes is marked with its note, and the lines after it are of the next cycle |
| where an entry belongs > the end of the work is marked | server/developers/sessions/where-a-line-belongs | The end of the work is marked, and nothing comes after it |
| reading a session > from a point on gives only what came after | server/developers/sessions/reading-from-a-line-on | What was written after that line is given, and nothing before it |
| reading a session > from the last entry on gives nothing | server/developers/sessions/reading-from-a-line-on | After its last line there is nothing |
| the live line of a piece of work > is the tool call that is running | server/developers/sessions/what-happens-now | It is the tool call that is running |
| the live line of a piece of work > is the last thing the agent said, when no tool is running | server/developers/sessions/what-happens-now | While no tool runs, it is what the agent said last |
| what the work has cost > is what the agent last reported | server/developers/sessions/what-the-work-has-cost | The work has cost what its agent said last, and not the sum of what it said |
| what the work has cost > adds up across the work of the day | server/developers/sessions/what-the-work-has-cost | The work of the day adds up |

## e2e/test/api/messages.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a message while the agent works > is read at once between tool calls | server/developers/messages/writing-to-an-agent | Between two tool calls the agent reads it at once |
| a message while the agent works > is queued while a tool call runs | server/developers/messages/writing-to-an-agent | While a tool call runs it is queued, and the human is told so |
| a message while the agent works > a queued message is read when the tool call finishes, and leaves the queue | server/developers/messages/writing-to-an-agent | The agent reads a queued message right after the call, and then it waits no more |
| a message while the agent works > queued messages are read in the order they were sent | server/developers/messages/writing-to-an-agent | It reads queued messages in the order in which they were written |
| a message while the agent works > does not move the work | server/developers/messages/writing-to-an-agent | A message does not move the work |
| taking a message back > a queued message that is taken back is never read | server/developers/messages/taking-a-message-back | The agent never reads it |
| taking a message back > a message that was read cannot be taken back | server/developers/messages/taking-a-message-back | One that the agent has read cannot be taken back |
| taking a message back > a message that never was cannot be taken back | server/developers/messages/taking-a-message-back | One that never was cannot be taken back |
| a message at a gate > is read at once, and is a question: the gate stays open | server/developers/messages/at-a-gate | The agent reads it at once, and the gate stays open |
| a message at a gate > the agent can answer, and the gate is still the human’s to decide | server/developers/messages/at-a-gate | The agent answers, and the human still has the same handoff to judge |
| a message at a gate > the gate can still be approved after the exchange | server/developers/messages/at-a-gate | The human can approve after such an exchange |
| a message the agent cannot read yet > to queued work waits until its agent starts | server/developers/messages/kept-for-later | Work in the queue has it when its agent starts |
| a message the agent cannot read yet > to paused work waits until it is resumed | server/developers/messages/kept-for-later | Paused work has it when the human resumes it |
| a message the agent cannot read yet > to failed work waits until it is retried | server/developers/messages/kept-for-later | Failed work has it when the human tries again |
| a message with files > carries them, and they become attachments of the work | server/developers/messages/writing-to-an-agent | A file that goes with a message becomes a file of the work |
| a message that is refused > one with no words | server/developers/messages/refused-messages | One with no words |
| a message that is refused > one to finished work | server/developers/messages/refused-messages | One to work that is done |
| a message that is refused > one to work that does not exist | server/developers/messages/refused-messages | One to work that does not exist |

## e2e/test/api/questions.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a question from the agent > puts the work in the human’s hands | server/developers/questions/a-question-with-answers | The human is asked, and told all that the agent says of it |
| a question from the agent > marks its step as asking | server/developers/questions/a-question-with-answers | The step of the agent is marked as asking |
| a question from the agent > picking an answer sets the agent to work again | server/developers/questions/a-question-with-answers | The human picks one of the answers |
| a question from the agent > the human can answer in their own words | server/developers/questions/a-question-with-answers | The human answers in their own words |
| a question from the agent > the question and its answer stay in the transcript | server/developers/questions/a-question-with-answers | The question stays in the session, with its answer |
| a question from the agent > a message sent while the agent asks is the answer | server/developers/questions/a-question-with-answers | What the human writes to the agent meanwhile is the answer |
| an answer that is refused > one that is none of the options | server/developers/questions/refused-answers | One that is none of the answers offered |
| an answer that is refused > one with no words | server/developers/questions/refused-answers | One with no words |
| an answer that is refused > one when nothing was asked | server/developers/questions/refused-answers | One to an agent that asked nothing |
| an answer that is refused > a second answer to the same question | server/developers/questions/refused-answers | A second one to the same question |
| a permission > is asked like a question, naming what the agent wants to run | server/developers/permissions/asked-for-a-permission | The human is asked, and told what the agent wants to run |
| a permission > carries the whole call, and still does after a restart | server/developers/permissions/asked-for-a-permission | The whole call is kept, and is there again after a crash |
| a permission > an answer is recorded, and the agent goes on | server/developers/permissions/asked-for-a-permission | The agent goes on with the answer, which stays in the session |
| a permission > can be denied with what to do instead | server/developers/permissions/asked-for-a-permission | The human can deny it, and say what to do instead |
| an agent that stops before its step is done > is waiting for a reply, with the last thing it said | server/developers/questions/an-agent-that-stopped | The human is asked with the last thing that it said, and has nothing to pick from |
| an agent that stops before its step is done > a reply sets it to work again on the same step | server/developers/questions/an-agent-that-stopped | A reply sets it to work again, on the same step |
| an agent that stops before its step is done > can hand over once it has its reply | server/developers/questions/an-agent-that-stopped | Once it has its reply it can hand over |
| an agent that goes on by itself after it stopped > is at work again, and needs no reply | server/developers/questions/an-agent-that-stopped | It is at work again, and needs no reply |
| an agent that goes on by itself after it stopped > can hand its step over | server/developers/questions/an-agent-that-stopped | It can hand its step over then |
| an agent that goes on by itself after it stopped > leaves a question open that it had asked | server/developers/questions/an-agent-that-stopped | A question that it had asked stays open |
| an agent that goes on by itself after it stopped > stays paused when it was paused | server/developers/questions/an-agent-that-stopped | Work that the human paused stays paused |
| what an agent cannot do while it waits for an answer > go on working | server/developers/questions/a-question-with-answers | Until then the agent does nothing more |

## e2e/test/api/events.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the stream of events > announces new work, whole | server/developers/sessions/told-as-it-happens | New work is told whole, as soon as it is added |
| the stream of events > announces each change of state with the work as it now stands | server/developers/sessions/told-as-it-happens | Work whose state changes is told as it now stands |
| the stream of events > announces each line of a session as it is written | server/developers/sessions/told-as-it-happens | A new line is told as it is written |
| the stream of events > announces a tool call when it starts, and the same entry again when it finishes | server/developers/sessions/told-as-it-happens | A tool call is told when it starts, and again, in the same line, when it ends |
| the stream of events > announces a queued message, and its reading | server/developers/sessions/told-as-it-happens | A message that is queued is told to wait |
|  | server/developers/sessions/told-as-it-happens | Once the agent reads that message, it waits no more |
| the stream of events > announces removed work | server/developers/sessions/told-as-it-happens | Work that the human discards is told to be gone |
| the stream of events > announces the project when its counts change | server/developers/sessions/told-as-it-happens | It is told how much work needs the human, and how many agents run |
| the stream of events > announces a saved flows file | server/developers/sessions/told-as-it-happens | It is told the flows when their file is saved |
| a reader that was away > gets what it missed, in order, when it says the last event it saw | server/developers/sessions/told-as-it-happens | It says what it heard last, and is told all that came after that, in order |
| a reader that was away > gets only what happens from now on when it names no event | server/developers/sessions/told-as-it-happens | An app that names nothing it heard is told only what happens from then on |

## e2e/test/ui/session.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| watching the agent > what it says appears as it says it | web/developers/sessions/watching-an-agent | What the agent says appears as it says it |
| watching the agent > its prose is drawn from markdown | web/developers/sessions/watching-an-agent | Its words are drawn from markdown |
| watching the agent > the line over the transcript says what it is doing | web/developers/sessions/watching-an-agent | The line over the session says what the agent is doing, until it waits for the human |
| watching the agent > a long session opens on its newest lines, and follows new ones | web/developers/sessions/watching-an-agent | A long session opens on its newest line |
|  | web/developers/sessions/watching-an-agent | It follows each new line |
| watching the agent > scrolling up stops the following, and Follow takes it up again | web/developers/sessions/watching-an-agent | Once the human scrolls up, it stays where they read |
|  | web/developers/sessions/watching-an-agent | Follow takes it to the newest line again |
| tool calls > a call is one line: the tool, what it was called with, and its result | web/developers/sessions/tool-calls-of-an-agent | The line says the tool, what it was called with, and how it ended |
| tool calls > opens to its output, and shuts again | web/developers/sessions/tool-calls-of-an-agent | It opens to what the call printed |
|  | web/developers/sessions/tool-calls-of-an-agent | It shuts again |
| tool calls > a running call says it is running, then shows its result | web/developers/sessions/tool-calls-of-an-agent | While the call runs the line says so, and then how it ended |
| tool calls > an edit opens to its diff, added and removed lines told apart | web/developers/sessions/tool-calls-of-an-agent | An edit opens to what it changed, with the lines put in and taken out told apart |
| tool calls > a subagent’s calls sit inside the call that started it | web/developers/sessions/tool-calls-of-an-agent | What a subagent calls is folded away inside of the call that started the subagent |
| tool calls > a long run of calls folds into one line that opens | web/developers/sessions/tool-calls-of-an-agent | A long run of calls is one line, which opens to them |
| tool calls > Fold all shuts every call that is open | web/developers/sessions/tool-calls-of-an-agent | "Fold all" shuts every call that is open |
| tool calls > thinking folds to a line that says how long, and opens | web/developers/sessions/tool-calls-of-an-agent | A thought is a line that says how long it took, and opens to the thought |
| markers > rule the log where a step began and where the human decided | web/developers/sessions/marks-in-a-session | Where a step began, and where the human decided and what they wrote |
| markers > say which cycle a step belongs to, from the second on | web/developers/sessions/marks-in-a-session | From the second cycle on, a mark says which cycle a step belongs to |
| markers > open to what the agent was told at that step | web/developers/sessions/marks-in-a-session | Under the mark of a step the human can open what the agent was told there |
| markers > the handoff stands in the log as a card that opens it | web/developers/sessions/marks-in-a-session | What the agent handed over is a card, which opens the handoff |
| the todo strip > shows the agent’s progress in a line, and opens to the list | web/developers/sessions/todo-list-of-an-agent | One line says how far the agent is, and opens to the whole list |
| the todo strip > is not there until the agent writes a list | web/developers/sessions/todo-list-of-an-agent | Until the agent writes one, there is none |
| messaging the agent > a message sent between tool calls appears in the transcript as the human’s | web/developers/messages/writing-from-the-session | Between two tool calls the message is in the session at once |
| messaging the agent > while the agent works, the composer says the message will queue | web/developers/messages/writing-from-the-session | The box says that the agent is at work, and that a message will queue |
| messaging the agent > a message sent while a tool call runs is shown as queued, with when it goes in | web/developers/messages/writing-from-the-session | While a tool call runs the message is shown as queued, with when the agent reads it |
| messaging the agent > a queued message moves into the transcript when the agent reads it | web/developers/messages/writing-from-the-session | A queued message moves into the session when the agent reads it |
| messaging the agent > a queued message can be taken back | web/developers/messages/writing-from-the-session | The human can take a queued message back, and the agent never reads it |
| messaging the agent > Shift and Enter make a new line, and do not send | web/developers/messages/writing-from-the-session | Shift and Enter begin a new line, and send nothing |
| messaging the agent > a file can go with a message | web/developers/messages/writing-from-the-session | A file can go with the message, and is a file of the work from then on |
| messaging the agent > at a gate the composer asks, and sends at once | web/developers/messages/writing-from-the-session | At a gate the box is there to ask, and the agent reads the question at once |
| messaging the agent > finished work has no composer | web/developers/messages/writing-from-the-session | Work that is done has no box, since there is no agent left to write to |
| interrupting and pausing > Interrupt stops the agent, marks the moment, and the composer waits for a message | web/developers/sessions/stopping-an-agent | The call that runs is broken off, and the session says who did it |
| interrupting and pausing > Escape interrupts too | web/developers/sessions/stopping-an-agent | The Escape key interrupts too |
| interrupting and pausing > Interrupt is offered only while the agent works | web/developers/sessions/stopping-an-agent | There is nothing to interrupt while the work waits for the human |
| interrupting and pausing > Pause holds the agent and Resume sets it going, each marked in the log | web/developers/sessions/stopping-an-agent | The human pauses the agent |
|  | web/developers/sessions/stopping-an-agent | The human sets it going again |
| a failure > is marked in the log with its error, and can be retried from there | web/developers/sessions/marks-in-a-session | A failure is marked with its error, and the human can try again from there |

## e2e/test/ui/questions.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a question from the agent > appears in the session with its detail and its answers as buttons | web/developers/questions/question-in-the-session | It appears where the agent asked it |
| a question from the agent > turns the work over to the human everywhere on the page | web/developers/questions/question-in-the-session | The head of the page says so, and the line over the session, the timeline and the list of all work |
| a question from the agent > the composer becomes the place to answer | web/developers/questions/question-in-the-session | The box under the session is there to answer |
| a question from the agent > the Handoff tab says the agent has a question, not a handoff | web/developers/questions/question-in-the-session | The tab for the handoff says that there is a question, and nothing to approve |
| answering > picking an answer records it, and the agent goes on | web/developers/questions/answering-in-the-session | A click on an answer is recorded, and the agent goes on |
| answering > the number keys pick an answer | web/developers/questions/answering-in-the-session | The number keys pick an answer |
| answering > the human can answer in their own words | web/developers/questions/answering-in-the-session | The human answers in their own words, and the box is for messages again |
| answering > the record of a question keeps what was asked, and opens to it | web/developers/questions/answering-in-the-session | The line of an answered question opens to what was asked |
| a permission > names what the agent wants to run, with allowing and denying as buttons | web/developers/permissions/permission-in-the-session | It names what the agent wants to run, with the answers as buttons |
| a permission > shows a command on the lines it is written on, so that none hides behind another | web/developers/permissions/permission-in-the-session | A command of several lines stands on several lines, so that none hides behind another |
| a permission > shows a character that would hide or reorder text by its code point | web/developers/permissions/permission-in-the-session | A character that would hide or turn the text around is shown by its number |
| a permission > shows the whole of a change to a file, and why Claude Code asks | web/developers/permissions/permission-in-the-session | A change to a file is shown whole, with why Claude Code asks |
| a permission > the record of what was allowed opens to the whole call | web/developers/permissions/permission-in-the-session | That line opens to the whole call that was allowed |
| a permission > allowing lets the agent go on, and is recorded | web/developers/permissions/permission-in-the-session | Once it is allowed the agent goes on, and a line keeps the answer |
| a permission > shows on the board as a question to answer | web/developers/permissions/permission-in-the-session | The board shows it as something to answer |
| an agent that stopped before its step was done > is shown as waiting for a reply, with the last thing it said | web/developers/questions/reply-to-a-stopped-agent | Its page says so, with the last thing that it said |
| an agent that stopped before its step was done > a reply sets it to work again | web/developers/questions/reply-to-a-stopped-agent | A reply sets it to work again |
| an agent that stopped before its step was done > shows on the board with Answer | web/developers/questions/reply-to-a-stopped-agent | The board shows what it said, and leads to the reply |
| Answer, from the board > opens the work on its session, at the question | web/developers/questions/question-in-the-session | From the board, "Answer" leads to the question |

## e2e/test/ui/permissions.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what agents may do without asking, in the status bar > is named as the settings name it, and explained to a pointer that rests on it | web/developers/permissions/permissions-in-the-status-bar | The bar names it, and explains it to a pointer that rests on it |
| what agents may do without asking, in the status bar > is there on a piece of work and on the flows too | web/developers/permissions/permissions-in-the-status-bar | It is there on the page of a piece of work |
|  | web/developers/permissions/permissions-in-the-status-bar | It is there on the flows |
| what agents may do without asking, in the status bar > is not shown while the link is lost: the next server may be started otherwise | web/developers/permissions/permissions-in-the-status-bar | It is gone while T-Flow is away, since the next start may be with others |
| agents that run with no permission checks > are warned of in the status bar | web/developers/permissions/permissions-in-the-status-bar | The bar says so in the color of a warning |
| agents that run with no permission checks > in a narrow window, with everything else the bar holds > are still warned of | web/developers/permissions/permissions-in-the-status-bar | It does so in a narrow window too, with everything else that the bar can hold |

## e2e/test/ui/outside-content.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| another page cannot show the app inside its own | web/developers/outside-content/app-in-another-page | The browser refuses to show it there |
| a picture in someone’s markdown is a link, and is fetched by nobody > in what an agent hands over | web/developers/outside-content/pictures-in-markdown | In what an agent hands over |
| a picture in someone’s markdown is a link, and is fetched by nobody > in what an agent says, by its address when it has no name | web/developers/outside-content/pictures-in-markdown | In what an agent says, where a picture with no name goes by its address |
| an attachment opened by itself > a page shows its own styles and pictures, runs nothing and loads nothing | web/developers/outside-content/files-opened-by-themselves | A page shows its own styles and pictures, runs nothing and loads nothing |
| an attachment opened by itself > a picture still shows | web/developers/outside-content/files-opened-by-themselves | A picture still shows |
| an attachment in the app > a picture is drawn | web/developers/outside-content/files-opened-by-themselves | A picture is drawn |
| an attachment in the app > a recording plays | web/developers/outside-content/files-opened-by-themselves | A recording can be played |

## packages/server/test/agents/introductions.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an agent whose session is gone is told its step, and the files that you gave it, not its own | server/agents/sessions/told-of-the-work-anew | It is told its step, and where to read the files that the human gave it, but none of its own |
| an agent whose session is gone while its work waits at your gate is not told to do your step | server/agents/sessions/told-of-the-work-anew | While the work waits at a gate, it is told that, and not to do what the human has to |

## packages/web/test/stores/session/asked-call.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the texts a permission shows under its call > are what a write writes, with how much there is to read | web/developers/permissions/what-a-permission-tells | What a write would put into a file, and how much there is to read |
| the texts a permission shows under its call > are what an edit replaces, and what with | web/developers/permissions/what-a-permission-tells | What an edit would take out, and what it would put in the place of that |
| the texts a permission shows under its call > say so when nothing is put in: the file or the text is emptied | web/developers/permissions/what-a-permission-tells | A write that empties a file says so |
|  | web/developers/permissions/what-a-permission-tells | An edit that only takes out says so |
| the texts a permission shows under its call > say how much of a long text is not shown | web/developers/permissions/what-a-permission-tells | Of a long text it says how much is not shown |
| the texts a permission shows under its call > end with whatever else the call is made with | web/developers/permissions/what-a-permission-tells | Whatever else the call is made with stands under it too |
| the texts a permission shows under its call > are none for a call that its own line tells whole | web/developers/permissions/what-a-permission-tells | A call that its one line tells whole has nothing under it |
| why Claude Code asks > is its reason, and the path it is about | web/developers/permissions/what-a-permission-tells | Why Claude Code asks, and the path that it is about |
| why Claude Code asks > is left out when it gives none | web/developers/permissions/what-a-permission-tells | A call that its one line tells whole has nothing under it |

## packages/web/test/stores/session/transcript.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a session’s transcript > keeps prose and tool calls in the order they were written, calls in a run | web/developers/sessions/how-a-session-is-drawn | Words and tool calls stand in the order in which they were written, calls in a row as one run |
| a session’s transcript > folds a long run of calls into one line, once something follows it | web/developers/sessions/how-a-session-is-drawn | It folds when something follows it, and the line says what the calls were |
| a session’s transcript > leaves a long run open while it is the newest thing, or a call in it still runs | web/developers/sessions/how-a-session-is-drawn | It stays open while it is the newest thing in the session |
|  | web/developers/sessions/how-a-session-is-drawn | It stays open while a call in it still runs |
| a session’s transcript > puts a subagent’s calls inside the call that started it | web/developers/sessions/how-a-session-is-drawn | What a subagent calls stands inside of the call that started the subagent |
| a session’s transcript > shows a call once, as it last was, when its entry is rewritten | web/developers/sessions/how-a-session-is-drawn | A call is drawn as it last was, when its line is written anew |
| a session’s transcript > puts what the agent was told under the marker of its step, whichever was written first | web/developers/sessions/how-a-session-is-drawn | What the agent was told stands under the mark of its step, though it was written first |

## packages/web/test/stores/session/visible-text.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a text a person must be able to trust > is drawn as it is, line breaks, tabs and other scripts too | web/developers/permissions/characters-that-hide | Everything that can be seen is drawn as it is, line breaks, tabs and other scripts too |
|  | web/developers/permissions/characters-that-hide | Of an empty text nothing is drawn |
| a text a person must be able to trust > shows a right-to-left override by its code point | web/developers/permissions/characters-that-hide | a right-to-left override is shown by its number |
| a text a person must be able to trust > shows an isolate by its code point | web/developers/permissions/characters-that-hide | an isolate is shown by its number |
| a text a person must be able to trust > shows a right-to-left mark by its code point | web/developers/permissions/characters-that-hide | a right-to-left mark is shown by its number |
| a text a person must be able to trust > shows a zero-width space by its code point | web/developers/permissions/characters-that-hide | a zero-width space is shown by its number |
| a text a person must be able to trust > shows a zero-width joiner by its code point | web/developers/permissions/characters-that-hide | a zero-width joiner is shown by its number |
| a text a person must be able to trust > shows a byte order mark by its code point | web/developers/permissions/characters-that-hide | a byte order mark is shown by its number |
| a text a person must be able to trust > shows a soft hyphen by its code point | web/developers/permissions/characters-that-hide | a soft hyphen is shown by its number |
| a text a person must be able to trust > shows a Hangul filler, which is a letter with nothing to see by its code point | web/developers/permissions/characters-that-hide | a Hangul filler, a letter is shown by its number |
| a text a person must be able to trust > shows a line separator, which breaks no line on a page by its code point | web/developers/permissions/characters-that-hide | a line separator is shown by its number |
| a text a person must be able to trust > shows an escape, which starts a terminal’s own commands by its code point | web/developers/permissions/characters-that-hide | an escape, as of terminals is shown by its number |
| a text a person must be able to trust > shows a backspace by its code point | web/developers/permissions/characters-that-hide | a backspace is shown by its number |
| a text a person must be able to trust > shows a next line by its code point | web/developers/permissions/characters-that-hide | a next line is shown by its number |
| a text a person must be able to trust > shows a tag character, beyond the first plane by its code point | web/developers/permissions/characters-that-hide | a tag character is shown by its number |
| a text a person must be able to trust > shows a carriage return, unless it only ends a line | web/developers/permissions/characters-that-hide | A carriage return in a line is shown, since what follows it could cover the line |
|  | web/developers/permissions/characters-that-hide | A carriage return that only ends a line is left out |
| a text a person must be able to trust > shows each of several | web/developers/permissions/characters-that-hide | Each of several is shown |

## packages/web/test/components/markdown.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an image in markdown > is a link that opens beside the app, with its alt text | web/developers/outside-content/pictures-in-markdown | It is a link with the words that the picture has in place of itself |
| an image in markdown > is told by its address when it has no alt text | web/developers/outside-content/pictures-in-markdown | With no such words, its address stands for it |
| an image in markdown > is a link too when its address is of this server, or is given further down | web/developers/outside-content/pictures-in-markdown | It is a link too when its address is one of T-Flow's own |
|  | web/developers/outside-content/pictures-in-markdown | It is a link too when its address is given further down |
| an image in markdown > inside a link is that link’s text: a badge leads where the link does | web/developers/outside-content/pictures-in-markdown | Inside of a link it is the words of that link, so that a badge leads where the link does |
| an image in markdown > is its alt text alone when its address is one that no link may have | web/developers/outside-content/pictures-in-markdown | With an address that no link may have, it is words alone: a picture in the text itself |
|  | web/developers/outside-content/pictures-in-markdown | With an address that no link may have, it is words alone: a script |
|  | web/developers/outside-content/pictures-in-markdown | With an address that no link may have, it is words alone: a picture with no words |
| a link in markdown > opens beside the app, and tells the other site nothing | web/developers/outside-content/pictures-in-markdown | A link that an agent wrote opens in a tab of its own, and tells the other site nothing |
