Feature: Work that failed stays on its step, and is retried there

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: Its step is marked as failed, and the work says the error and needs the human
    When that agent fails with "API error 529: overloaded. Gave up after 5 retries."
    Then the work failed with "API error 529: overloaded. Gave up after 5 retries."
    And the work needs the human
    And the work says that this is happening now: "API error 529: overloaded. Gave up after 5 retries."
    And the work is on the step "Implement" of the stage "Develop", in cycle 1
    And the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | done        |
      | Approve the plan          | done        |
      | Write the tests first     | done        |
      | Review the tests          | done        |
      | Implement                 | failed      |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |

  Scenario: The session ends with the error
    When that agent fails with "API error 529: overloaded. Gave up after 5 retries."
    Then the session ends with this line:
      | what             | words                                               |
      | the agent failed | API error 529: overloaded. Gave up after 5 retries. |

  Scenario: Once retried, its agent is told one thing more, and is on the same step
    Given that agent fails with "API error 529: overloaded. Gave up after 5 retries."
    And its agent was told 3 things in all
    When the human retries the work
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And the work says nothing of a failure any more
    And its agent was told 4 things in all
    And the last thing its agent was told contains each of these:
      | API error 529: overloaded. Gave up after 5 retries. |
