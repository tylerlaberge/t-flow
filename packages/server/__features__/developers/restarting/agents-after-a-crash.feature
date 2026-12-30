Feature: Agents go on by themselves after T-Flow crashed

  Everything is saved as it happens. So a crash, or a power cut, changes nothing but that agents start anew.

  Scenario Outline: An agent that was at work goes on with its step by itself, after <what>
    Given work whose agent is on the step "Implement"
    And its agent said "Implementing against the approved tests."
    When T-Flow <ends and starts>
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And it needs nothing of the human
    And the work says that it was taken up again after a restart
    And its agent goes on

    Examples:
      | what         | ends and starts             |
      | a crash      | is killed, and starts again |
      | a clean stop | restarts                    |

  Scenario: It is told that T-Flow restarted, and which step it is on
    Given work whose agent is on the step "Implement"
    When T-Flow is killed, and starts again
    Then the last thing its agent was told contains each of these:
      | The T-Flow server restarted while you were working |
      | Your step now: Develop · Implement                 |

  Scenario: Its session is whole, and then marks the restart
    Given work whose agent is on the step "Implement"
    And its agent said "Implementing against the approved tests."
    And its agent made the tool call "Edit src/dlq/replay.service.ts", which ended like this:
      | result | +7 −3 |
    And the human has read the session of the work
    When T-Flow is killed, and starts again
    Then the session still begins with all that they had read
    And the last marks in the session are:
      | mark             |
      | server-restarted |
