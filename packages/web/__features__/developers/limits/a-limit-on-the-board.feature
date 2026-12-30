Feature: When a limit of the plan is reached, the app says what each agent waits for

  It asks nothing of the human: the agents go on by themselves once the limit has reset.

  Background:
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"

  Scenario: The rows say what they wait for, and nothing waits on the human
    Given work "CSV export for the delivery log" that waits in the queue
    And the human is on the board
    When the agent of "Rate-limit the events API" reaches the 5-hour limit, which resets in 3 hours
    Then "In flight" has the row "Rate-limit the events API", which tells "Waits for your 5-hour Claude limit to reset."
    And "In flight" has the row "CSV export for the delivery log", which tells "Starts when your 5-hour Claude limit resets."
    And the pill in the top bar says "All clear"

  Scenario: The row moves on by itself once the limit has reset
    Given the human is on the board
    And that agent reached the 5-hour limit, which resets in 3 seconds
    And the row "Rate-limit the events API" contains the words "Waits for your 5-hour Claude limit to reset."
    When that limit has reset
    Then the row "Rate-limit the events API" says "Agent"
    And the row "Rate-limit the events API" does not contain the word "limit to reset"

  Scenario: The session marks when the limit was reached, and when it has reset
    Given the human is on the page of the work
    And that agent reached the 5-hour limit, which resets in 3 seconds
    And the session has the mark "Your 5-hour Claude limit was reached · the agent waits"
    When that limit has reset
    Then the session has the mark "Your Claude limit has reset · the agent goes on"
