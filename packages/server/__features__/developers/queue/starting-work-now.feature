Feature: Queued work that the human starts now does not wait for a place

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And work "Endpoint settings: validate the URL" that waits in the queue

  Scenario: Its agent starts at once with its step, as one more than the limit
    When the human starts the work now
    Then its agent is working
    And the work has no place in the queue
    And 3 of 2 agents run, and 0 pieces of work wait in the queue
    And the last thing its agent was told contains each of these:
      | Your step now: Plan · Write the plan |

  Scenario: The work behind it moves up
    Given work "Bump Node to 22" that waits in the queue
    When the human starts the work "Endpoint settings: validate the URL" now
    Then the work "Bump Node to 22" is number 1 in the queue

  Scenario: While there are more agents than the limit, a place that comes free is not given away
    Given the human started the work now
    And work "Bump Node to 22" that waits in the queue
    When the agent of "Rate-limit the events API" hands over "Plan written"
    Then the work "Bump Node to 22" is number 1 in the queue
    And 2 of 2 agents run, and 1 piece of work waits in the queue

  Scenario: Work whose agent is at it already cannot be started
    When the human starts the work "Rate-limit the events API" now
    Then the request is refused with status 409 and the code "not_queued"
    And the work "Rate-limit the events API" is now working
