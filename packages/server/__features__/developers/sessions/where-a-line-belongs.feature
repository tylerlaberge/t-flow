Feature: Each line of a session says where in the flow it was written

  The session also marks where the work changed hands, so that it reads as one story.

  Scenario: A line has the cycle, the stage and the step that the work was on
    Given work whose agent is on the step "Write the tests first"
    When its agent says "Tests first, and nothing else in this commit."
    Then the session ends with this line:
      | what           | words                                         | cycle | stage | step                  |
      | the agent said | Tests first, and nothing else in this commit. | 1     | TDD   | Write the tests first |

  Scenario: An approval is marked with the note of the human, and then the step that it starts
    Given work that waits at the gate "Approve the plan"
    When the human approves with the note "Good. Keep it per API key."
    Then the session ends with these lines:
      | what                          | stage | step                  |
      | the human approved            | Plan  | Approve the plan      |
      | the step began                | TDD   | Write the tests first |
      | the agent was told what to do | TDD   | Write the tests first |
    And the approval in the session has the note "Good. Keep it per API key."

  Scenario: A request for changes is marked with its note, and the lines after it are of the next cycle
    Given work that waits at the gate "Approve the plan"
    When the human asks for changes with the note "Use a token bucket."
    Then the session ends with these lines:
      | what                          | cycle | stage | step             |
      | the human asked for changes   | 1     | Plan  | Approve the plan |
      | the step began                | 2     | Plan  | Write the plan   |
      | the agent was told what to do | 2     | Plan  | Write the plan   |
    And the request for changes in the session has the note "Use a token bucket."

  Scenario: The end of the work is marked, and nothing comes after it
    Given work whose agent is on the step "Write the plan"
    When each step after that is handed over or approved
    Then the session ends with this line:
      | what              |
      | the work was done |
