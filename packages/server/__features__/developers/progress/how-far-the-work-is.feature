Feature: A piece of work says how far through its flow it is

  Each step of the flow is done, the current one, or still to do.

  Scenario: At a gate the steps before it are done, and those after it are still to do
    Given work that waits at the gate "Review the tests"
    Then the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | done        |
      | Approve the plan          | done        |
      | Write the tests first     | done        |
      | Review the tests          | waiting     |
      | Implement                 | not-started |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |

  Scenario: The step that the agent is on is being worked on
    Given work whose agent is on the step "Implement"
    Then the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | done        |
      | Approve the plan          | done        |
      | Write the tests first     | done        |
      | Review the tests          | done        |
      | Implement                 | working     |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |

  Scenario: Every step of finished work is done
    Given work that waits at the gate "Merge"
    When the human approves
    Then the steps of the work stand like this:
      | step                      | state |
      | Write the plan            | done  |
      | Approve the plan          | done  |
      | Write the tests first     | done  |
      | Review the tests          | done  |
      | Implement                 | done  |
      | Run the code-review agent | done  |
      | Approve the code          | done  |
      | Merge                     | done  |
