Feature: When T-Flow goes, what runs goes on, and what waits does not run

  Otherwise all that waited would start at once.

  Background:
    Given only 1 command that begins with "check all" may run at once
    And an agent at work on "Rate-limit the events API"

  Scenario: A command that runs goes on to its end
    Given the agent of "Rate-limit the events API" started "check all unit", and reads what comes of it
    And the check "unit" runs, and no other
    And T-Flow was killed, and started again
    When the check "unit" ends
    Then the agent of "Rate-limit the events API" reads this, and nothing else:
      """
      checked unit
      exit 0
      """

  Scenario: One that waits ends without having run, and says so
    Given an agent at work on "CSV export for the delivery log"
    And the agent of "Rate-limit the events API" is running "check all unit"
    And the agent of "CSV export for the delivery log" started "check all types", and reads what comes of it
    And 1 of 1 heavy commands runs, and 1 waits
    When T-Flow is killed, and starts again
    Then the agent of "CSV export for the delivery log" reads this, and nothing else:
      """
      T-Flow: waiting for a turn to run "check all types" (1 of 1 running).
      T-Flow stopped before "check all types" had its turn. It has not run.
      exit 75
      """
    And these checks have started, in this order:
      | unit |
