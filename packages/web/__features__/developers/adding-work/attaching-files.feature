Feature: The human adds files to new work

  Background:
    Given the human is in the Add work form
    And the human described the work as "Mark an endpoint degraded after 5 failures"

  Scenario: The files are listed, each with its size
    When the human attaches these files:
      | degraded-badge-sketch.png |
      | failure-streak-query.sql  |
    Then the form lists these files:
      | file                      | size  |
      | degraded-badge-sketch.png | 70 B  |
      | failure-streak-query.sql  | 101 B |

  Scenario: A file can be taken off again before the work starts
    Given the human attached these files:
      | degraded-badge-sketch.png |
      | failure-streak-query.sql  |
    When the human takes off the file "failure-streak-query.sql"
    Then the form lists these files:
      | file                      | size |
      | degraded-badge-sketch.png | 70 B |

  Scenario: The files that are left go with the work
    Given the human attached these files:
      | degraded-badge-sketch.png |
      | failure-streak-query.sql  |
    And the human took off the file "failure-streak-query.sql"
    When the human starts the work
    Then the work "Mark an endpoint degraded after 5 failures" is on the board, with these files:
      | degraded-badge-sketch.png |
