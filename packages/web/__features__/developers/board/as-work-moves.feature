Feature: The board follows the work while the human looks on

  Nothing here needs the page to be loaded again. "Needs you" and "In flight" are sections of the board.

  Scenario: Work whose agent hands over goes to the end of "Needs you"
    Given work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    And an agent at work on "Bump Node to 22"
    And an agent at work on "Rate-limit the events API"
    And the human is on the board
    And the board shows under "In flight", from the top:
      | Bump Node to 22           |
      | Rate-limit the events API |
    When its agent hands over "Plan written"
    Then the board shows under "Needs you", from the top:
      | CSV export for the delivery log |
      | Rate-limit the events API       |
    And the board shows under "In flight", from the top:
      | Bump Node to 22 |
    And the board has these sections, from the top:
      | Needs you | 02 |
      | In flight | 01 |

  Scenario: Work that is approved goes back to "In flight", at its next step
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the human is on the board
    And the row "Rate-limit the events API" says "You"
    When the work is approved
    Then "In flight" has the row "Rate-limit the events API", which says "Agent"
    And the row "Rate-limit the events API" contains the words "Write the tests first"

  Scenario: Work that is finished leaves "Needs you", and is counted under "Done today"
    Given work "Rate-limit the events API" that waits at the gate "Merge"
    And the human is on the board
    And the board has these sections, from the top:
      | Needs you | 01 |
    When the work is approved
    Then the board has these sections, from the top:
      | Done today | 01 |

  Scenario: Work that is discarded leaves the board
    Given an agent at work on "Bump Node to 22"
    And an agent at work on "Rate-limit the events API"
    And the human is on the board
    And the row "Rate-limit the events API" says "Agent"
    When the work is discarded
    Then the board shows under "In flight", from the top:
      | Bump Node to 22 |

  Scenario: A row says what its agent does, as it does it
    Given an agent at work on "Dead-letter queue: filter by endpoint"
    And the human is on the board
    And the row "Dead-letter queue: filter by endpoint" does not contain the word "Bash"
    When its agent starts the tool call "Bash pnpm vitest run src/dlq/replay.service.test.ts"
    Then the row "Dead-letter queue: filter by endpoint" contains the words "Bash pnpm vitest run src/dlq/replay.service.test.ts"

  Scenario: The rows of "In flight" stay where they are, whatever their agents do
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And an agent at work on "Bump Node to 22"
    And the human is on the board
    When the agent of "Rate-limit the events API" says "Still planning."
    Then the row "Rate-limit the events API" contains the words "Still planning."
    And the board shows under "In flight", from the top:
      | Rate-limit the events API       |
      | CSV export for the delivery log |
      | Bump Node to 22                 |
