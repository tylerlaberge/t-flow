Feature: Marks in the session say where the work changed hands

  Scenario: Where a step began, and where the human decided and what they wrote
    Given work that waits at the gate "Approve the plan"
    And the human approved with the note "Good. Keep it per API key."
    When the human opens the page of the work
    Then the session has the mark "Plan · Write the plan"
    And the session has the mark "You approved: Approve the plan", with the note "Good. Keep it per API key."
    And the session has the mark "TDD · Write the tests first"

  Scenario: From the second cycle on, a mark says which cycle a step belongs to
    Given work that waits at the gate "Approve the plan"
    And the human asked for changes with the note "Use a token bucket."
    When the human opens the page of the work
    Then the session has the mark "You requested changes: Approve the plan · back to Plan", with the note "Use a token bucket."
    And the session has the mark "Plan · Write the plan · cycle 2"

  Scenario: Under the mark of a step the human can open what the agent was told there
    Given work whose agent is on the step "Write the plan"
    And the human is on the page of the work
    And the session does not show "Read the issue and the code it touches."
    When the human opens what the agent was told at "Plan · Write the plan"
    Then the session shows "Read the issue and the code it touches."

  Scenario: What the agent handed over is a card, which opens the handoff
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: a bucket per API key"
    And the human opens the tab "Details" of the work
    And the tab "Details" is open
    When the human presses "Open" on the card of the handoff "Plan: a bucket per API key"
    Then the tab "Handoff" is open

  Scenario: A failure is marked with its error, and the human can try again from there
    Given work whose agent is on the step "Implement"
    And that agent fails with "API error 529: overloaded. Gave up after 5 retries."
    And the human is on the page of the work
    And the session has the mark "Failed · API error 529: overloaded. Gave up after 5 retries."
    When the human presses "Retry from here" at the mark "Failed · API error 529: overloaded. Gave up after 5 retries."
    Then the line over the session is "working · Implement", and for how long
