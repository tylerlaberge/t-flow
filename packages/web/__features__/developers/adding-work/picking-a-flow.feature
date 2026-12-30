Feature: The human picks the flow that new work follows

  Scenario: Every flow is offered with its shape, and the default one is picked
    When the human is in the Add work form
    Then the form offers these flows:
      | flow            | shape              | picked |
      | GitHub issue    | 5 stages · 4 gates | yes    |
      | Quick fix       | 3 stages · 2 gates | no     |
      | Hardened change | 7 stages · 5 gates | no     |

  Scenario: The work follows the flow that was picked
    Given the human is in the Add work form
    And the human described the work as "Bump Node to 22"
    And the human picked the flow "Quick fix"
    When the human starts the work
    Then the row "Bump Node to 22" contains the words "Quick fix"
    And the row "Bump Node to 22" contains the words "Make the fix"

  Scenario: Where there is only one flow, the form names it and offers no choice
    Given these flows, each with a step of the agent's and then a gate:
      | flow      |
      | Quick fix |
    When the human is in the Add work form
    Then the form offers no flows to pick from
    And the form contains the words "Follows the Quick fix flow."

  Scenario: Where the last flow is deleted while the form is open, it says so and starts nothing
    Given the human is in the Add work form
    And the human described the work as "Bump Node to 22"
    And "Start work" is on
    When the human deletes the flows file
    Then the form contains the words "No flows yet. Add one on the Flows page."
    And "Start work" is off

  Scenario: It says so just the same before a repository is picked
    Given quietloop/ledger is on the board too
    And the human is in the Add work form
    And the form has "Pick a repository" for the repository
    When the human deletes the flows file
    Then the form contains the words "No flows yet. Add one on the Flows page."

  Scenario: With no flow left, it says nothing any more of when the work starts
    Given the human is in the Add work form
    And the form says of the start "0 of 4 agents are running. This starts now."
    When the human deletes the flows file
    Then the form contains the words "No flows yet. Add one on the Flows page."
    And the form says nothing of the start
