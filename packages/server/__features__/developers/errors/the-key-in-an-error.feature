Feature: No error gives a key of T-Flow away

  Whoever has T-Flow's key can have it start agents, which run commands. What a program prints as it fails may
  hold that key, since it is in the address that the human opens. Here a hook of the repository prints it.

  {key} stands for that key, and {turn key} for the one by which a heavy command asks for its turn.

  Scenario Outline: Where <the key> was, the app is told that there was one
    Given a hook of the repository that says "Opened with <written>, as told", and fails whenever git makes a worktree
    And the app listens to what changes
    When the human adds work described as "Bump Node to 22"
    Then the request is refused with status 500 and the code "internal_error"
    And the refusal has the words "Opened with (a key of T-Flow), as told"
    And "<written>" is nowhere in the refusal and its details
    And "<written>" is nowhere in the 1 error that T-Flow keeps
    And "<written>" is nowhere in the 1 error that the app is told of

    Examples:
      | the key                    | written    |
      | the key of T-Flow          | {key}      |
      | the key for heavy commands | {turn key} |

  Scenario: No piece of the key is left where a long text was cut
    Given a hook of the repository that says 700 times "{key}", and fails whenever git makes a worktree
    When the human adds work described as "Bump Node to 22"
    Then the request is refused with status 500 and the code "internal_error"
    And no 8 characters in a row of the key of T-Flow are in the refusal and its details
    And no 8 characters in a row of the key of T-Flow are in the 1 error that T-Flow keeps

  Scenario: Only who has the key is told of the errors
    Given there is a branch "tf" already
    And T-Flow failed to add the work "Bump Node to 22"
    And T-Flow keeps 1 error
    When a caller without the key asks for the errors
    Then the request is refused with status 401 and the code "no_key"
    And the refusal does not have the words "refs/heads/tf"
