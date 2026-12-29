Feature: The human sees what the work of an agent has cost

  An agent says from time to time what its work has cost so far, from the start on: the tokens that went in
  and came out, and the dollars.

  Scenario: The work has cost what its agent said last, and not the sum of what it said
    Given work whose agent is on the step "Write the plan"
    And its agent reported that the work has cost this so far:
      | tokens in | tokens out | dollars |
      | 120000    | 4000       | 0.42    |
    When its agent reports that the work has cost this so far:
      | tokens in | tokens out | dollars |
      | 212000    | 9500       | 0.81    |
    Then the work says that it has cost this:
      | tokens in | tokens out | dollars |
      | 212000    | 9500       | 0.81    |

  Scenario: The work of the day adds up
    Given an agent at work on "Rate-limit the events API per API key"
    And its agent reported that the work has cost this so far:
      | tokens in | tokens out | dollars |
      | 100000    | 5000       | 0.5     |
    And an agent at work on "CSV export for the delivery log"
    When its agent reports that the work has cost this so far:
      | tokens in | tokens out | dollars |
      | 50000     | 1000       | 0.25    |
    Then all work of the day has cost this:
      | tokens in | tokens out | dollars |
      | 150000    | 6000       | 0.75    |
