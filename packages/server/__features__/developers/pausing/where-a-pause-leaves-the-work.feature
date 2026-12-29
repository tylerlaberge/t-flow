Feature: Paused work stays where it was, and goes on from there

  Its flow has the stages Plan, TDD, Develop, Review and Merge. The step "Implement" is in Develop.

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: The work stays on its step, which is marked as paused, and needs nothing of the human
    When the human pauses the work
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And it needs nothing of the human
    And the work says that this is happening now: "You paused it. It holds no place until you resume it."
    And the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | done        |
      | Approve the plan          | done        |
      | Write the tests first     | done        |
      | Review the tests          | done        |
      | Implement                 | paused      |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |

  Scenario: What the agent was running is cut off
    Given its agent started the tool call "Bash pnpm vitest run src/dlq"
    When the human pauses the work
    Then the session has one line for that call, which says:
      | call  | Bash pnpm vitest run src/dlq |
      | state | interrupted                  |

  Scenario: Once resumed, its agent is told one thing more, and is on the same step
    Given that agent is paused
    And its agent was told 3 things in all
    When the human resumes the work
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And its agent was told 4 things in all
    And the last thing its agent was told contains each of these:
      | The human paused you, and has now resumed you. |
    And its agent goes on

  Scenario: The session tells of the pause, and of its end
    Given that agent is paused
    When the human resumes the work
    Then the last marks in the session are:
      | mark    |
      | paused  |
      | resumed |
