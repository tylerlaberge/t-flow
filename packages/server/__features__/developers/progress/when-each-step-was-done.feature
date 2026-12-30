Feature: Each step of a piece of work says when it began, and when it was done

  Scenario: A step that is done has both times, the current one has begun, and those after it have neither
    Given work whose agent is on the step "Write the tests first"
    Then the steps of the work say of their times:
      | step                      | began | done |
      | Write the plan            | yes   | yes  |
      | Approve the plan          | yes   | yes  |
      | Write the tests first     | yes   | no   |
      | Review the tests          | no    | no   |
      | Implement                 | no    | no   |
      | Run the code-review agent | no    | no   |
      | Approve the code          | no    | no   |
      | Merge                     | no    | no   |
    And no step began before the one before it was done

  Scenario: Once changes are asked for, the steps of the new cycle are to begin anew
    Given work that waits at the gate "Review the tests"
    When the human asks for changes with the note "Use a token bucket."
    Then the steps of the work say of their times:
      | step                      | began | done |
      | Write the plan            | yes   | no   |
      | Approve the plan          | no    | no   |
      | Write the tests first     | no    | no   |
      | Review the tests          | no    | no   |
      | Implement                 | no    | no   |
      | Run the code-review agent | no    | no   |
      | Approve the code          | no    | no   |
      | Merge                     | no    | no   |
