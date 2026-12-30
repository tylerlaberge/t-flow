Feature: The human pauses work that waits in the queue

  Background:
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits in the queue

  Scenario: It is held back, and there was no agent of its own to stop
    When the human pauses the work
    Then the work is now paused
    And the work "Rate-limit the events API" is now working
    And 1 agent runs

  Scenario: It cannot be paused twice
    Given the human paused the work
    When the human pauses the work
    Then the request is refused with status 409 and the code "not_running"
    And the work is now paused

  Scenario: Once it starts, its agent is told its first step, and nothing of the pause
    Given the human paused the work
    And the human resumed the work
    When the human pauses the work "Rate-limit the events API"
    Then the work is now working
    And its agent was told 1 thing in all
    And the last thing its agent was told contains each of these:
      | CSV export for the delivery log      |
      | Your step now: Plan · Write the plan |
    And the last thing its agent was told does not contain "paused"

  Scenario: Work that is resumed while no place is free goes to the back of the queue
    Given work "Endpoint settings: validate the URL" that waits in the queue
    And the human paused the work "CSV export for the delivery log"
    When the human resumes the work "CSV export for the delivery log"
    Then the work "Endpoint settings: validate the URL" is number 1 in the queue
    And the work "CSV export for the delivery log" is number 2 in the queue
