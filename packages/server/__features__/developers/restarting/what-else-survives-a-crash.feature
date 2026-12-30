Feature: Nothing that the human knew of their work is lost when T-Flow crashes

  Background:
    Given work whose agent is on the step "Implement"

  Rule: What waited for the human still does

    Scenario: A question is still open
      Given that agent asks "Fix it here, or as a follow-up?", to be answered with "Fix it here" or "Follow-up"
      When T-Flow is killed, and starts again
      Then its agent still asks "Fix it here, or as a follow-up?"

    Scenario: It can be answered then, and the agent goes on
      Given that agent asks "Fix it here, or as a follow-up?", to be answered with "Fix it here" or "Follow-up"
      And T-Flow was killed, and started again
      When the human answers with the option "Follow-up"
      Then its agent is working
      And the session has the answer "Follow-up" to it

    Scenario: Work that had stopped stays as it was, paused or failed
      Given that agent is paused
      And work "CSV export for the delivery log" whose agent failed with "API error 529: overloaded."
      When T-Flow is killed, and starts again
      Then the work failed with "API error 529: overloaded."
      And all work stands like this:
        | work                                  | state  |
        | Rate-limit the events API per API key | paused |
        | CSV export for the delivery log       | failed |

  Rule: A message that the agent had not read still waits for it

    Background:
      Given that agent is paused
      And the human wrote "Cap a single replay at 500 deliveries." to the agent, which cannot read it yet

    Scenario: It is there after the crash
      When T-Flow is killed, and starts again
      Then the message "Cap a single replay at 500 deliveries." waits to be read
      And its agent has read no message

    Scenario: The agent reads it when it goes on
      Given T-Flow was killed, and started again
      When the human resumes the work
      Then its agent has read these messages of the human:
        | Cap a single replay at 500 deliveries. |

  Rule: What belongs to the work is kept

    Scenario: Its cycle, its history and every handoff
      Given work "CSV export for the delivery log" that waits at the gate "Review the tests"
      And the human asked for changes with the note "Replays must keep their key."
      And the human has read the history and the handoffs of the work
      When T-Flow is killed, and starts again
      Then the work is in cycle 2
      And its history and its handoffs are all just as they had read them

    Scenario: Its files, every byte of them
      Given the human attached the file "dlq-replay-selected.webm"
      And T-Flow was killed, and started again
      And the files of the work are:
        | name                     |
        | dlq-replay-selected.webm |
      When the file "dlq-replay-selected.webm" is fetched
      Then the whole file is sent, as "video/webm"

    Scenario: Its worktree and its branch
      Given the human has seen where its worktree is, and its branch
      When T-Flow is killed, and starts again
      Then the work still has that worktree and that branch, and git knows of no other worktree
