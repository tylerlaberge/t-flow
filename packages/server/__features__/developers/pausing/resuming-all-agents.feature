Feature: The human resumes all that is paused at once

  Scenario: Each agent goes on where it was, and one that had asked asks again
    Given work "Rate-limit the events API" whose agent is on the step "Implement"
    And an agent at work on "CSV export for the delivery log"
    And that agent asks "Which delimiter?", to be answered with "Comma" or "Tab"
    And all agents are paused
    When the human resumes all agents
    Then T-Flow answers with this work, in this order:
      | work                            | state   | step           |
      | Rate-limit the events API       | working | Implement      |
      | CSV export for the delivery log | asking  | Write the plan |
    And its agent still asks "Which delimiter?"
    And the last thing the agent of "Rate-limit the events API" was told contains "The human paused you, and has now resumed you."

  Scenario: What the human had paused by hand is resumed too
    Given work "Rate-limit the events API" whose agent is paused
    And an agent at work on "CSV export for the delivery log"
    And all agents are paused
    When the human resumes all agents
    Then T-Flow answers with this work, in this order:
      | work                            | state   |
      | Rate-limit the events API       | working |
      | CSV export for the delivery log | working |

  Scenario: The work of every repository on the board is resumed
    Given an agent at work on "Rate-limit the events API"
    And quietloop/ledger is on the board too
    And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
    And all agents are paused
    When the human resumes all agents
    Then T-Flow answers with this work, in this order:
      | work                                    | state   |
      | Rate-limit the events API               | working |
      | Round half to even in the trial balance | working |

  Scenario: Nothing changes when nothing is paused
    Given an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    When the human resumes all agents
    Then T-Flow answers with no work
    And all work is just as it was before

  Scenario: Where there are fewer places than work, the oldest gets one, and the rest queues in its order
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits in the queue
    And work "Bump Node to 22" that waits in the queue
    And all agents are paused
    When the human resumes all agents
    Then T-Flow answers with this work, in this order:
      | work                            | state   | place in the queue |
      | Rate-limit the events API       | working |                    |
      | CSV export for the delivery log | queued  | 1                  |
      | Bump Node to 22                 | queued  | 2                  |
