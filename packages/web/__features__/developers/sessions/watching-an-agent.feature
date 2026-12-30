Feature: The human watches an agent at work, as it happens

  The page of a piece of work shows the session of its agent, as a Claude Code session shows it.

  Scenario: What the agent says appears as it says it
    Given work whose agent is on the step "Write the plan"
    And the human is on the page of the work
    When its agent says "Before I plan, I will read how a request reaches the events route."
    Then the session shows that the agent said "Before I plan, I will read how a request reaches the events route."

  Scenario: Its words are drawn from markdown
    Given work whose agent is on the step "Write the plan"
    And its agent said "The guard runs **after authentication**, in `RateLimitGuard`."
    When the human opens the page of the work
    Then in what the agent said, "after authentication" is set in heavy type, and "RateLimitGuard" as code

  Scenario: The line over the session says what the agent is doing, until it waits for the human
    Given work whose agent is on the step "Implement"
    And the human is on the page of the work
    And the line over the session is "working · Implement", and for how long
    And its agent handed over "Implemented"
    When its agent hands over "Code review: no findings"
    Then the line over the session is "waiting on you", and for how long

  Rule: The newest line stays in view, until the human reads further up

    Background:
      Given work whose agent is on the step "Write the plan"
      And its agent said 80 lines, from "Line 1 of 80." to "Line 80 of 80."
      And the human is on the page of the work

    Scenario: A long session opens on its newest line
      Then "Line 80 of 80." is in view at the end of the session

    Scenario: It follows each new line
      Given "Line 80 of 80." is in view at the end of the session
      When its agent says "And one more line."
      Then "And one more line." is in view at the end of the session

    Scenario: Once the human scrolls up, it stays where they read
      When the human scrolls up to "Line 1 of 80."
      And its agent says "A line written while reading above."
      Then "A line written while reading above." is in the session, and out of view

    Scenario: Follow takes it to the newest line again
      Given the human scrolls up to "Line 1 of 80."
      And its agent said "A line written while reading above."
      And "A line written while reading above." is in the session, and out of view
      When the human presses "Follow" in the session
      Then "A line written while reading above." is in view at the end of the session
