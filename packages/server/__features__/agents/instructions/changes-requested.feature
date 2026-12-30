Feature: An agent whose work is sent back is told why

  Scenario: The agent is told the note, the gate it is from, and the step it is on again
    Given work that waits at the gate "Review the tests"
    When the human asks for changes with the note "Replay must be idempotent."
    Then the last thing its agent was told contains each of these:
      | Replay must be idempotent.                           |
      | Review the tests                                     |
      | Read the issue and the code it touches. Write a plan |
