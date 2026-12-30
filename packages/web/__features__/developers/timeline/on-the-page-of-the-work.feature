Feature: The page of a piece of work has its timeline at large

  Scenario: Every stage and every step is named
    Given work that waits at the gate "Review the tests"
    When the human opens the page of the work
    Then the timeline on the page says "GitHub issue flow: stage 2 of 5, TDD. Waiting on you: Review the tests."
    And the timeline on the page names these stages:
      | Plan    |
      | TDD     |
      | Develop |
      | Review  |
      | Merge   |
    And it names each step under its node:
      | Write the plan            |
      | Approve the plan          |
      | Write the tests first     |
      | Review the tests          |
      | Implement                 |
      | Run the code-review agent |
      | Approve the code          |
      | Merge                     |

  Scenario: A finished step leads to where it began in the session
    Given work whose agent is on the step "Write the plan"
    And that agent said 60 lines
    And the work came to the gate "Review the tests"
    And the human is on the page of the work
    And the session does not show where "Plan · Write the plan" began
    When the human presses the step "Write the plan" of the timeline
    Then the session shows where "Plan · Write the plan" began
