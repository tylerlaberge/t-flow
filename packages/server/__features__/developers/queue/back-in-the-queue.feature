Feature: Work that needs an agent again queues when none is free

  Two agents may work at once here. When "Rate-limit the events API" gives up its place, the work that waited
  starts in it.

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And work "Endpoint settings: validate the URL" that waits in the queue

  Rule: Approved work waits on its next step

    Background:
      Given the agent of "Rate-limit the events API" handed over "Plan written"

    Scenario: It is first in the queue
      When the human approves the work "Rate-limit the events API"
      Then all work stands like this:
        | work                                | state   | step                  | place in the queue |
        | Rate-limit the events API           | queued  | Write the tests first | 1                  |
        | CSV export for the delivery log     | working | Write the plan        |                    |
        | Endpoint settings: validate the URL | working | Write the plan        |                    |

    Scenario: It starts that step once a place comes free, and its agent is told it
      Given the human approved the work "Rate-limit the events API"
      When the agent of "CSV export for the delivery log" hands over "Plan written"
      Then all work stands like this:
        | work                                | state   | step                  |
        | Rate-limit the events API           | working | Write the tests first |
        | CSV export for the delivery log     | waiting | Approve the plan      |
        | Endpoint settings: validate the URL | working | Write the plan        |
      And the last thing the agent of "Rate-limit the events API" was told contains "Use the tdd skill, first half."

  Rule: So does work whose agent had stopped

    Scenario: Work that is resumed
      Given the human paused the work "Rate-limit the events API"
      When the human resumes the work "Rate-limit the events API"
      Then the work "Rate-limit the events API" is number 1 in the queue

    Scenario: Work that is retried
      Given the agent of "Rate-limit the events API" failed
      When the human retries the work "Rate-limit the events API"
      Then the work "Rate-limit the events API" is number 1 in the queue
