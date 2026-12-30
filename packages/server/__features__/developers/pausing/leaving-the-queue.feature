Feature: Queued work that the human pauses gives up its place in the queue

  Background:
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits in the queue

  Scenario: The work behind it moves up
    Given work "Bump Node to 22" that waits in the queue
    When the human pauses the work "CSV export for the delivery log"
    Then all work stands like this:
      | work                            | state   | place in the queue |
      | Rate-limit the events API       | working |                    |
      | CSV export for the delivery log | paused  |                    |
      | Bump Node to 22                 | queued  | 1                  |

  Scenario: It stays paused though a place comes free
    Given the human paused the work
    When the agent of "Rate-limit the events API" hands over "Plan written"
    Then the work is now paused
    And 0 of 1 agents run, and 0 pieces of work wait in the queue

  Scenario: Resumed while a place is free, it begins as it would have
    Given the human paused the work
    And the agent of "Rate-limit the events API" handed over "Plan written"
    When the human resumes the work
    Then its agent is working
    And the work is on the step "Write the plan" of the stage "Plan", in cycle 1
    And its agent was told 1 thing in all
    And the last thing its agent was told contains each of these:
      | CSV export for the delivery log |
