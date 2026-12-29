Feature: The human has a draft changed

  A draft need not be right at once. The human says what to change in it, and Claude writes it again.

  The flow "Bug fix" here has two steps of the agent's, "Write a failing test" and "Fix the bug",
  and then a gate, "Look it over".

  Scenario: Claude writes the flow again, and the draft is the new one
    Given the human has the draft "Bug fix"
    And Claude will write the flow "Bug fix" again, with a gate "Approve the test"
    When the human asks for this change to the draft: "I want to approve the test before the fix."
    Then the steps of the draft are:
      | stage     | step                 | by    |
      | Reproduce | Write a failing test | agent |
      | Reproduce | Approve the test     | human |
      | Fix       | Fix the bug          | agent |
      | Fix       | Look it over         | human |

  Scenario: A change with nothing in it is refused, and Claude is not asked again
    Given the human has the draft "Bug fix"
    When the human asks for a change to the draft in spaces alone
    Then the request is refused with status 400 and the code "invalid_input"
    And Claude was asked for a flow 1 time
