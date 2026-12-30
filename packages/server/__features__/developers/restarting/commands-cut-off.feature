Feature: A command that ran when T-Flow ended is cut off, and not run again unasked

  Nobody knows how far it came. So the agent waits until the human resumes the work.

  Background:
    Given work whose agent is on the step "Implement"

  Scenario Outline: The work waits for the human on its step, after <what>
    Given that agent is running the command "docker build -t switchyard:dev ."
    When T-Flow <ends and starts>
    Then the work is now interrupted
    And the work needs the human
    And the work is on the step "Implement" of the stage "Develop", in cycle 1
    And the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | done        |
      | Approve the plan          | done        |
      | Write the tests first     | done        |
      | Review the tests          | done        |
      | Implement                 | interrupted |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |
    And the work says that this is happening now: "Was running Bash docker build -t switchyard:dev . when the server stopped. Run it again?"
    And 0 agents run

    Examples:
      | what         | ends and starts             |
      | a crash      | is killed, and starts again |
      | a clean stop | restarts                    |

  Scenario: The session shows the command as cut off
    Given its agent started the tool call "Bash docker build -t switchyard:dev ."
    When T-Flow is killed, and starts again
    Then the session has one line for that call, which says:
      | call  | Bash docker build -t switchyard:dev . |
      | state | interrupted                           |

  Scenario: The agent goes on once the human resumes the work, and is told which command that was
    Given that agent is running the command "docker build -t switchyard:dev ."
    And T-Flow was killed, and started again
    When the human resumes the work
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And the work says that it was taken up again after a restart
    And the last thing its agent was told contains each of these:
      | The T-Flow server stopped while you were running: Bash docker build -t switchyard:dev . |
