Feature: The N key leads to the next thing that waits on the human

  Scenario: From the board it opens what has waited longest
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    And an agent at work on "Bump Node to 22"
    And the human is on the board
    And the pill in the top bar says "2 need you"
    When the human presses the key "n"
    Then the heading of the page is "Rate-limit the events API"

  Scenario: From the Flows view too it opens what has waited longest
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    And the human is on the Flows view
    And the pill in the top bar says "2 need you"
    When the human presses the key "n"
    Then the heading of the page is "Rate-limit the events API"

  Scenario Outline: From the page of work that waits it opens the one after it: <how>
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    And the human is on the page of "<from>"
    And the pill in the top bar says "2 need you"
    When the human presses the key "n"
    Then the heading of the page is "<to>"

    Examples:
      | how                            | from                            | to                              |
      | what began to wait after it    | Rate-limit the events API       | CSV export for the delivery log |
      | from the last, the first again | CSV export for the delivery log | Rate-limit the events API       |

  Scenario: When nothing waits, the human stays where they are
    Given an agent at work on "Rate-limit the events API"
    And the human is on the board
    And the pill in the top bar says "All clear"
    When the human presses the key "n"
    Then the human is still on the board

  Scenario: When nothing waits but the work that is open, the human stays there
    Given an agent at work on "Bump Node to 22"
    And work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And the pill in the top bar says "1 needs you"
    When the human presses the key "n"
    Then the human is still on the page of the work
