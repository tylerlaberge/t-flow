Feature: The page of a piece of work opens at the tab that the human needs

  Scenario: While the agent works it opens at "Details"
    Given work whose agent is on the step "Implement"
    When the human opens the page of the work
    Then the tab "Details" is open

  Scenario: At a gate it opens at "Handoff"
    Given work that waits at the gate "Approve the plan"
    When the human opens the page of the work
    Then the tab "Handoff" is open

  Scenario: It turns to "Handoff" as soon as the agent hands over
    Given work whose agent is on the step "Write the plan"
    And the human is on the page of the work
    And the tab "Details" is open
    When its agent hands over "Plan written"
    Then the tab "Handoff" is open

  Scenario: A tab that the human picked stays, whatever the agent hands over
    Given work whose agent is on the step "Write the plan"
    And the human is on the page of the work
    And the human picked the tab "History"
    When its agent hands over "Plan written"
    Then the head of the page says "Your turn"
    And the tab "History" is open

  Scenario Outline: An address may name the tab <tab>
    Given work whose agent is on the step "Implement"
    When the human opens the tab "<tab>" of the work
    Then the tab "<tab>" is open

    Examples:
      | tab         |
      | Handoff     |
      | Attachments |
      | Details     |
      | History     |

  Scenario: A tab that the human picked is in the address, and opens again when the page is loaded again
    Given work whose agent is on the step "Implement"
    And the human is on the page of the work
    And the human picked the tab "History"
    When the human loads the page again
    Then the tab "History" is open
    And that tab is named in the address of the page
