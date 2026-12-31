Feature: In a narrow window no key decides what the human cannot see

  Under 960 wide a question of the agent's, or what it handed over, may be behind the open tab. A key that would
  answer it, or approve it, first has to have it in view.

  Background:
    Given a window that is 800 wide and 800 high

  Scenario: A number picks a tab while the question is behind another one, and an answer once it is in view
    Given work whose agent is on the step "Implement"
    And the human is on the page of the work
    And the human picked the tab "Details"
    And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
    And the head of the page says "Your turn"
    When the human presses the key "1"
    Then the tab "Handoff" is open
    And the head of the page says "Your turn"
    When the human picks the tab "Session"
    Then the card is in view
    When the human presses the key "1"
    Then in place of the card a line says that the human answered "Stream"

  Scenario: Command and Enter lead to the handoff while it is behind the session, and approve it once it is in view
    Given work whose agent is on the step "Write the plan"
    And the human is on the page of the work
    And the human types "Keep it per API key." in the box
    And its agent handed over "Plan written"
    And the head of the page says "Your turn"
    And the tab "Session" is open
    When the human presses the key "ControlOrMeta+Enter"
    Then the tab "Handoff" is open
    And the head of the page says "Your turn"
    When the human presses the key "ControlOrMeta+Enter"
    Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."

  Scenario: The Tab key goes from the tabs into the session, which is under them
    Given work whose agent is on the step "Implement"
    And the human is on the page of the work
    And the tab "Session" is open
    When the human goes on from the tab "Session" with the Tab key
    Then the focus is in the session
