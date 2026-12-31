Feature: Beside a piece of work is the list of all work, to go from one to the next

  Scenario: It has the sections of the board, and marks the work that is open
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And an agent at work on "CSV export for the delivery log"
    When the human opens the page of "CSV export for the delivery log"
    Then the list of all work has these sections:
      | Needs you | 01 |
      | In flight | 01 |
    And the list of all work is, from the top:
      | title                           | says             | open |
      | Rate-limit the events API       | Approve the plan |      |
      | CSV export for the delivery log | Write the plan   | yes  |

  Scenario: What waits on the human stands out in it, and so does what went wrong
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "Bump Node to 22" whose agent failed with "API error 529: overloaded."
    And an agent at work on "CSV export for the delivery log"
    When the human opens the page of "CSV export for the delivery log"
    Then the list of all work says these in these colors:
      | title                           | says                    | color                      |
      | Rate-limit the events API       | Approve the plan        | the amber of the human     |
      | Bump Node to 22                 | Failed · Write the plan | the red of what went wrong |
      | CSV export for the delivery log | Write the plan          | the grey of all else       |

  Scenario: It leads to another piece of work
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the human is on the page of "Rate-limit the events API"
    When the human picks "CSV export for the delivery log" in the list of all work
    Then the heading of the page is "CSV export for the delivery log"
    And the address of the page is that of the work "CSV export for the delivery log"

  Scenario: It follows the work as it changes hands
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the human is on the page of "Rate-limit the events API"
    And the list of all work has these sections:
      | In flight | 02 |
    When the agent of "CSV export for the delivery log" hands over "Plan written"
    Then the list of all work has these sections:
      | Needs you | 01 |
      | In flight | 01 |
    And the list of all work is, from the top:
      | title                           | says             | open |
      | CSV export for the delivery log | Approve the plan |      |
      | Rate-limit the events API       | Write the plan   | yes  |

  Scenario: It leads back to the board
    Given an agent at work on "Rate-limit the events API"
    And the human is on the page of the work
    When the human picks "Board" in the list of all work
    Then the board is open, with the row "Rate-limit the events API"
