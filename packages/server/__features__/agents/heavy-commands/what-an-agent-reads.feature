Feature: To an agent, a heavy command is as if it had run directly

  The heavy command here is "check all", which runs the check that it names until that ends. It prints one line
  then: "checked unit".

  Background:
    Given only 1 command that begins with "check all" may run at once
    And an agent at work on "Rate-limit the events API"
    And the agent of "Rate-limit the events API" started "check all unit", and reads what comes of it
    And the check "unit" runs, and no other

  Scenario: The agent reads its output and its exit code
    When the check "unit" ends with the exit code 3
    Then the agent of "Rate-limit the events API" reads this, and nothing else:
      """
      checked unit
      exit 3
      """

  Scenario: Only while it waits, the agent reads that it does
    Given an agent at work on "CSV export for the delivery log"
    When the agent of "CSV export for the delivery log" starts "check all types", and reads what comes of it
    Then the agent of "CSV export for the delivery log" reads this, and nothing else:
      """
      T-Flow: waiting for a turn to run "check all types" (1 of 1 running).
      """

  Scenario: That it waits is no part of its output, which an agent may keep or hand on
    Given an agent at work on "CSV export for the delivery log"
    When the agent of "CSV export for the delivery log" starts "check all types", and keeps its output in one file and its errors in another
    Then the errors of "CSV export for the delivery log" say this, and its output says nothing:
      """
      T-Flow: waiting for a turn to run "check all types" (1 of 1 running).
      """
