Feature: Where an address names no work, the page says so

  Scenario: It leads back to the board
    When the human opens the page of work that does not exist
    Then the page has the heading "No such work"
    And the page says "It may have been discarded."
    When the human follows the link "Back to the board"
    Then the board is open, and says "The line is clear."

  Scenario: Work that is discarded while its page is open
    Given an agent at work on "Rate-limit the events API"
    And the human is on the page of the work
    When the work is discarded
    Then the page has the heading "No such work"
