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

  Scenario: Where the agent waited for a subagent, that is what was cut off, and not what the subagent ran
    Given its agent started the tool call "Agent code-reviewer · Review the diff"
    And the call "Bash pnpm vitest run" was started inside of "Agent code-reviewer · Review the diff"
    When T-Flow is killed, and starts again
    Then the work is now interrupted
    And the work says that this is happening now: "Was running Agent code-reviewer · Review the diff when the server stopped. Run it again?"

  Rule: A command of a subagent in the background is no command of the agent, which goes on by itself

    Scenario: The subagent's command is cut off, and the agent does not wait for the human
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm vitest run"
      When T-Flow is killed, and starts again
      Then its agent is working
      And the work says that it was taken up again after a restart
      And the last thing its agent was told contains each of these:
        | The T-Flow server restarted while you were working. |
      And the tool calls of the session stand like this:
        | call                                  | state       |
        | Agent code-reviewer · Review the diff | done        |
        | Bash pnpm vitest run                  | interrupted |

  Rule: Work that an earlier T-Flow left stuck goes on after the update

    That one took the call of a subagent for the agent's own, and held back what the human wrote.

    Background:
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm vitest run"

    Scenario: The agent at work goes on by itself, and reads what waited
      When T-Flow is updated from one that took "Bash pnpm vitest run" for the agent's own, and held back "Run only the replay tests."
      Then its agent is working
      And its agent has read these messages of the human:
        | Run only the replay tests. |
      And no message waits to be read

    Scenario: The agent at a gate reads what waited, and the gate stays open
      Given the work came to the gate "Approve the code"
      When T-Flow is updated from one that took "Bash pnpm vitest run" for the agent's own, and held back "Why a new table?"
      Then the work still waits at the gate "Approve the code", in cycle 1
      And its agent has read these messages of the human:
        | Why a new table? |
      And no message waits to be read
