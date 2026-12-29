Feature: The human has no flows yet

  T-Flow brings no flow of its own. Until the human adds one there is nothing for work to follow, and
  that is a state like any other, not a problem.

  Scenario: There are none, and nothing is wrong
    Given there are no flows yet
    Then there are no flows, and nothing is wrong with that
    And T-Flow says that the flows are in "~/.t-flow/flows.yaml", and that nothing is wrong with the file

  Scenario Outline: T-Flow starts just the same on <what>
    Given the flows file says "<text>"
    When the human starts T-Flow
    Then T-Flow starts, and says "No flows yet: add one on the Flows page of the app."
    And there are no flows, and nothing is wrong with that

    Examples:
      | what                              | text      |
      | an empty file                     |           |
      | a file with only a comment        | # Ours.   |
      | a file that says it has none      | flows: {} |
      | a file with nothing after "flows" | flows:    |

  Scenario: No work can be added
    Given there are no flows yet
    When the human adds the work "Bump Node to 22", and names no flow
    Then the request is refused with status 400 and the code "unknown_flow"
    And the refusal says "There are no flows yet. Add a flow first."
    And there is no work on the board
