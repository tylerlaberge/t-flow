Feature: A turn to run a heavy command is given once, and only while T-Flow runs

  One heavy command may run at once here.

  Background:
    Given a heavy command of "Rate-limit the events API" asked for its turn
    And a heavy command of "CSV export for the delivery log" asked for its turn

  Scenario: A command that is said to have ended twice frees one place, and not two
    Given a heavy command of "Bump Node to 22" asked for its turn
    When it is said twice that the command of "Rate-limit the events API" has ended
    Then these had their turn, in this order:
      | Rate-limit the events API       |
      | CSV export for the delivery log |
    And 1 command still runs, and 1 waits

  Scenario: Once T-Flow is about to stop, a place that comes free is given to nobody
    Given T-Flow is about to stop, and gives no more turns
    When the command of "Rate-limit the events API" ends
    Then these had their turn, in this order:
      | Rate-limit the events API |
    And the command of "CSV export for the delivery log" still waits
