Feature: What the human says while the worktree of an agent is gone is not lost

  An agent can hear nothing without its worktree, since it works there. It is told what the human said once it has
  one again: once, and after the word that its worktree was made anew.

  Rule: At a gate

    Background:
      Given work that waits at the gate "Approve the plan"
      And its agent committed "Pin the limit" on the branch of the work

    Scenario: The human approves with a note, and the agent is told it when they retry the work
      Given somebody deleted the worktree of the work
      When the human approves with the note "Use a token bucket."
      Then the work comes to have failed on the step "Write the tests first", and needs the human
      When the human retries the work
      Then the last thing its agent was told contains, one after the other:
        | Your worktree was made anew                                                |
        | The human approved "Approve the plan", with this note: Use a token bucket. |
        | Your step now: TDD · Write the tests first                                 |
      And its agent goes on
      And the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
      And the work is now working

    Scenario: There is no Retry at a gate, so a message has the worktree made anew at once
      Given somebody deleted the worktree of the work
      When the human writes "Why Redis?" to the agent
      Then that message was read at once
      And the last thing its agent was told contains, one after the other:
        | Your worktree was made anew      |
        | The work waits for the human now |
      And the last thing its agent was told does not contain "Your step now"
      And its agent has read these messages of the human:
        | Why Redis? |
      When its agent says "Two servers would each keep a bucket of their own.", and ends its turn
      Then the work still waits at the gate "Approve the plan", in cycle 1
      And the work says nothing of a failure
      And the last commit in its worktree is "Pin the limit", with the branch of the work checked out
      When the human approves
      Then the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
      And its agent goes on
      And the work is now working

    Scenario: The command that the agent of the old worktree was in the middle of holds no message back
      Given the human wrote "Why Redis?" to the agent, which read it
      And its agent started the tool call "Bash pnpm vitest run"
      And somebody deleted the worktree of the work
      When the human writes "And who empties it?" to the agent
      Then that message was read at once
      And its agent has read these messages of the human:
        | Why Redis?          |
        | And who empties it? |
      And the session has one line for that call, which says:
        | call  | Bash pnpm vitest run |
        | state | interrupted          |
      And the work still waits at the gate "Approve the plan", in cycle 1

    Scenario: Two messages at the same moment have one made, and the agent hears both
      Given somebody deleted the worktree of the work
      When the human writes "Why Redis?" and "And why now?" to the agent at the same moment
      Then its worktree is the only one that git knows of
      And its agent has read just these messages of the human, in any order:
        | Why Redis?   |
        | And why now? |
      And its agent was told just once that its worktree was made anew

    Scenario: Where the branch is gone too, a message is refused with what is gone, and nothing is made
      Given somebody deleted the worktree of the work, and its branch
      When the human writes "Why Redis?" to the agent
      Then the request is refused with this reason, where {worktree} and {branch} are those of the work:
        | Its worktree is gone: {worktree}.                                   |
        | The branch {branch} is gone too, so there is nothing to go on from. |
      And the work still waits at the gate "Approve the plan", in cycle 1
      And its agent has read no message
      And git knows of no worktree

  Rule: While the agent is at its step

    Background:
      Given work whose agent is on the step "Implement"

    Scenario: An answer is told with its question, once the human retries the work
      Given that agent asks "Which key do I sign with?", to be answered with "KMS" or "Vault"
      And somebody deleted the worktree of the work
      When the human answers with the option "KMS"
      Then the work comes to have failed on the step "Implement", and needs the human
      When the human retries the work
      Then the work is now working
      And the last thing its agent was told contains, one after the other:
        | Your worktree was made anew |
        | Which key do I sign with?   |
        | KMS                         |

    Scenario: A message is told with its file, which is where the agent may read it
      Given somebody deleted the worktree of the work
      When the human writes "Mind this log." to the agent, with the file "vitest-dlq.log"
      Then the work comes to have failed on the step "Implement", and needs the human
      When the human retries the work
      Then the last thing its agent was told contains, one after the other:
        | Your worktree was made anew |
        | Mind this log.              |
      And its agent was told where to read "vitest-dlq.log", and the file is there

    Scenario: It is told once, and not again with whatever comes next
      Given somebody deleted the worktree of the work
      When the human writes "Mind the changelog." to the agent
      Then the work comes to have failed on the step "Implement", and needs the human
      When the human retries the work
      And the human pauses the work, and resumes it
      Then its agent was told "Mind the changelog." in just one instruction
