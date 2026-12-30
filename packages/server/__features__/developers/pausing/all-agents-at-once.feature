Feature: The human pauses all agents at once

  It pauses each piece of work that an agent is on or that waits for one, as if each had been paused by hand.

  Scenario: Those at work and those that ask are paused, each on the step where it was
    Given work "Rate-limit the events API" whose agent is on the step "Implement"
    And an agent at work on "CSV export for the delivery log"
    And that agent asks "Which delimiter?", to be answered with "Comma" or "Tab"
    When the human pauses all agents
    Then T-Flow answers with this work, in this order:
      | work                            | state  | step           | what it says                                          |
      | Rate-limit the events API       | paused | Implement      | You paused it. It holds no place until you resume it. |
      | CSV export for the delivery log | paused | Write the plan | You paused it. It holds no place until you resume it. |
    And all work stands like this:
      | work                            | state  | step           |
      | Rate-limit the events API       | paused | Implement      |
      | CSV export for the delivery log | paused | Write the plan |
    And 0 agents run
    And no agent does anything any more

  Scenario: Work that is queued is paused too, and does not start in the place that comes free
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits in the queue
    When the human pauses all agents
    Then T-Flow answers with this work, in this order:
      | work                            | state  |
      | Rate-limit the events API       | paused |
      | CSV export for the delivery log | paused |
    And all work stands like this:
      | work                            | state  |
      | Rate-limit the events API       | paused |
      | CSV export for the delivery log | paused |
    And the agent of "CSV export for the delivery log" was told nothing yet
    And 0 of 1 agents run, and 0 pieces of work wait in the queue

  Scenario: Work at a gate, work that failed and work that is done stay just as they were
    Given work "Bump Node to 22" that is done
    And work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "CSV export for the delivery log" whose agent failed with "API error 529: overloaded."
    When the human pauses all agents
    Then T-Flow answers with no work
    And all work is just as it was before

  Scenario: All of it is still paused after T-Flow crashed
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And all agents are paused
    When T-Flow is killed, and starts again
    Then all work stands like this:
      | work                            | state  |
      | Rate-limit the events API       | paused |
      | CSV export for the delivery log | paused |
    And 0 agents run

  Rule: It is no mode: what is set going after it starts as always

    Background:
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And an agent at work on "CSV export for the delivery log"
      And all agents are paused

    Scenario: Work that is approved after it goes on with its next step
      When the human approves the work "Rate-limit the events API"
      Then all work stands like this:
        | work                            | state   | step                  |
        | Rate-limit the events API       | working | Write the tests first |
        | CSV export for the delivery log | paused  | Write the plan        |

    Scenario: Work that is added after it starts
      When the human adds work described as "Bump Node to 22"
      Then its agent is working

  Rule: It reaches the agents of every repository on the board

    Background:
      Given an agent at work on "Rate-limit the events API"
      And quietloop/ledger is on the board too
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger

    Scenario: Those of another repository are paused with the rest
      When the human pauses all agents
      Then T-Flow answers with this work, in this order:
        | work                                    | state  |
        | Rate-limit the events API               | paused |
        | Round half to even in the trial balance | paused |

    Scenario: Work on hold is left as it is, since its repository is not there
      Given the folder of quietloop/ledger was deleted, and T-Flow has seen that
      When the human pauses all agents
      Then T-Flow answers with this work, in this order:
        | work                      | state  |
        | Rate-limit the events API | paused |
      And the work "Round half to even in the trial balance" is now working
