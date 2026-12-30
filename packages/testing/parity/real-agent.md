# The real agent

Which scenario covers each test of these two files. All of them run a real Claude agent, so nothing runs them
but `npm run e2e:live`. A test that several scenarios cover has a row for each.

## e2e/test/live/real-agent.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a real agent > does its step in its own worktree, and hands it over through T-Flow | server/agents/real-agent/doing-its-step.live | It works in its own worktree, and what it hands over waits for the human |
| a real agent > its session shows the tools it used, its handoff and what it cost | server/agents/real-agent/doing-its-step.live | The session has the file that it wrote, its handoff and what that has cost |
| a real agent > says how full its context is, and how much of the Claude plan is used | server/agents/real-agent/doing-its-step.live | T-Flow says how full its context is, and how much of the plan is used |
| a real agent > is told the human’s note when a gate is approved, and acts on it | server/agents/real-agent/doing-its-step.live | It is told the note that the human approves with, and acts on it |
| a real agent > asks the human a question with answers to pick, and uses the answer | server/agents/real-agent/asking-the-human.live | Under "permissions: accept-edits" it asks its question, and uses the answer |
| a real agent > asks before it runs a command, and runs it once allowed | server/agents/real-agent/asking-the-human.live | Under "accept-edits" the command runs once the human has allowed it |
| a real agent > attaches a file as proof | server/agents/real-agent/attaching-proof.live | The work has the file, with the caption that the flow asked for |
| a real agent, given a link > reads it, names the work after what it says, and links what it is told to | server/agents/real-agent/reading-a-link.live | It names the work after what it read, and links what the flow has it link |
| a real agent, with a model picked for its work > runs with that model, and not with the one of the settings | server/agents/real-agent/its-model.live | That model is not the one that the settings name |
| a real agent, with a model picked for its work > has models to pick from, which Claude Code offers this account | server/agents/real-agent/its-model.live | The human picks from the models that Claude Code offers their account |
| a real agent, when the server is killed > waits to be resumed when it was in a command, then finishes its step | server/agents/real-agent/after-a-crash.live | One that was in the middle of a command waits for the human, and then finishes its step |
| a real agent, when the server is killed > still has its question after the restart, and goes on once it is answered | server/agents/real-agent/after-a-crash.live | One that had asked still has its question, and goes on once that is answered |
| two real agents, with room for one heavy command > run theirs one after the other, and both finish | server/agents/real-agent/heavy-commands.live | Two agents run theirs one after the other, and both finish their step |
| a real agent that waits for a command it left running > stays where it was paused when the command ends, and hands over once resumed | server/agents/real-agent/heavy-commands.live | It does not go on by itself |
|  | server/agents/real-agent/heavy-commands.live | It hands its step over once it is resumed |
| a real agent, in auto mode > runs a harmless command without asking the human, and finishes its step | server/agents/real-agent/asking-the-human.live | Under "auto" the command runs, and the human is asked nothing |
| a real agent, in auto mode > still puts its own questions to the human | server/agents/real-agent/asking-the-human.live | Under "permissions: auto" it asks its question, and uses the answer |
| a real agent that finishes the last step > makes room for the next one, and its worktree is taken back | server/agents/real-agent/the-last-step.live | Both pieces of work are done, one after the other, and their worktrees are gone |
| a real Claude, asked for a flow > writes one that T-Flow can run, from a description in three sentences | server/agents/real-agent/writing-a-flow.live | A description in three sentences becomes a flow that T-Flow can run |
| a real Claude, asked for a flow > and what it wrote is added to the flows file, where work can follow it | server/agents/real-agent/writing-a-flow.live | What it wrote can be added to the flows, for work to follow |

## e2e/test/live/come-back.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a real agent, whose repository came back somewhere else, goes on with what it knew | server/agents/real-agent/after-a-new-copy.live | It writes down the word that it was told before the first copy was deleted |
