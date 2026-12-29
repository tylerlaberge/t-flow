Feature: Nothing moves by itself for a human who has asked their system for less motion

  Scenario: The mark of an agent at work holds still
    Given an agent at work on "Rate-limit the events API"
    And the human has asked their system for less motion
    When the human opens the board
    Then the row "Rate-limit the events API" says "Agent"
    And nothing on the page moves by itself

  Scenario: For anybody else it moves, for as long as the agent works
    Given an agent at work on "Rate-limit the events API"
    When the human opens the board
    Then the row "Rate-limit the events API" says "Agent"
    And something on the page moves by itself
