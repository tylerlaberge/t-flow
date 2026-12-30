Feature: An agent that reached a limit of the plan waits for the reset, and its work has not failed

  Scenario: The work is still being worked on, says what it waits for, and needs nothing of the human
    Given work whose agent is on the step "Implement"
    When that agent reaches the 5-hour limit, which resets in 3 hours
    Then its agent is working
    And the work is on the step "Implement" of the stage "Develop", in cycle 1
    And the work says that this is happening now: "Waits for your 5-hour Claude limit to reset."
    And the work says nothing of a failure
    And it needs nothing of the human

  Scenario: It says so when it is the weekly limit
    Given work whose agent is on the step "Write the plan"
    When that agent reaches the weekly limit, which resets in 3 hours
    Then the work says that this is happening now: "Waits for your weekly Claude limit to reset."

  Scenario: It says when its agent tries again, if Claude did not say when the limit resets
    Given work whose agent is on the step "Write the plan"
    When that agent reaches a limit, and Claude does not say which one or when it resets
    Then the work says that this is happening now: "Waits for your Claude limit to reset. Tries again every 15 minutes."

  Scenario: Its session marks when the limit was reached, and when it has reset
    Given work whose agent is on the step "Implement"
    When that agent reaches the 5-hour limit, which resets in 2 seconds
    Then the last marks in the session are:
      | mark          |
      | limit-reached |
    And once the limit has reset, the last mark in the session is "limit-reset"

  Scenario: Work that the human paused meanwhile stays paused, while the other goes on
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the agents of "Rate-limit the events API" and "CSV export for the delivery log" reached the 5-hour limit, which resets in 2 seconds
    When the human pauses the work "Rate-limit the events API"
    Then once the limit has reset, the agent of "CSV export for the delivery log" is told to carry on
    And the work "Rate-limit the events API" is now paused
