Feature: A board far larger than any that a person fills is read in a moment

  One server shows the board to every page and makes every move, and it does nothing else while it reads. So
  whatever it reads at every look has to be found by an index, and not by going through all there is.

  Scenario: Ten thousand pieces of work, with a hundred thousand files, are listed and read in less than five seconds
    Given a board with 10000 pieces of work in the queue, each with 10 files
    When the board is listed whole, and the files, the handoffs and the unread messages of each piece of work are read
    Then that takes less than 5 seconds
    And all 10000 are listed in the order of the queue, each with its number there and its 10 files
    And each had its 10 files read

  Scenario: What was spent on a day is found among millions of rows
    When the board adds up what was spent since a moment
    Then SQLite goes by an index to what was spent since then, and reads nothing of before
