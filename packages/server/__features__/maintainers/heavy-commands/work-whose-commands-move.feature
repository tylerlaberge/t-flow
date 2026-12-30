Feature: Whoever shows the work is told of all that has a heavy command, each time that one moves

  Every piece of work that waits says how many run, so each has to be shown anew.

  Scenario: One asks for its turn, then another, and then the first has ended
    Given somebody listens to which work has heavy commands that move
    And a heavy command of "Rate-limit the events API" asked for its turn
    And a heavy command of "CSV export for the delivery log" asked for its turn
    When the command of "Rate-limit the events API" ends
    Then they are told of this work, time after time:
      | Rate-limit the events API                                  |
      | Rate-limit the events API, CSV export for the delivery log |
      | Rate-limit the events API, CSV export for the delivery log |
