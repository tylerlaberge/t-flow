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
