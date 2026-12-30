Feature: A board keeps all that is on it when its tables change

  What T-Flow keeps is in the tables of one database. A new T-Flow may need others than the one before it, so
  each change to them has a number, and T-Flow makes those that a board has not had yet when it opens it.

  Scenario: What T-Flow has no use for any more goes from the board, and nothing else
    Given a board with the first 9 changes to its tables, and a row in each that says something in every column
    When T-Flow opens that board
    Then these columns are gone from it, and no other:
      | repositories.board_taken    |
      | repositories.board_to_check |
      | work.notice                 |
    And everything else in its rows is as it was
    And its tables are those of a new board
