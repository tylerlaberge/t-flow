Feature: A change that cannot be saved leaves everything as it was

  Everything that a move changes is saved in one change of the database, or none of it is.

  Scenario: On a full disk the change fails, and says why
    Given a database that keeps the note "before"
    And its disk has no room left
    When T-Flow keeps 100 long notes there, all in one change
    Then that fails with "database or disk is full"
    And the database has these notes, and no other:
      | before |

  Scenario: Once there is room again, T-Flow goes on with it
    Given a database that keeps the note "before"
    And its disk has no room left
    And T-Flow keeps 100 long notes there, all in one change
    When its disk has room again, and T-Flow keeps the note "after"
    Then the database has these notes, and no other:
      | before |
      | after  |
