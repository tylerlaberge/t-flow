Feature: After a restart, agents pick up where they were

  Scenario: An agent that was at work goes on by itself, and is told that T-Flow restarted
    Given work whose agent is on the step "Implement"
    When T-Flow restarts
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And the work says that it was taken up again after a restart
    And the last thing its agent was told contains each of these:
      | The T-Flow server restarted while you were working |
      | Your step now: Develop · Implement                 |

  Scenario: Work at a gate is as it was, and its agent is told nothing
    Given work that waits at the gate "Approve the plan"
    When T-Flow restarts
    Then the work still waits at the gate "Approve the plan", in cycle 1
    And the work does not say that it was taken up again
    And its agent was told 1 thing in all

  Rule: A command that was cut off is not run again unasked

    Scenario: The agent that ran it waits for the human, and holds no place
      Given work whose agent is on the step "Implement"
      And that agent is running the command "docker build ."
      When T-Flow restarts
      Then the work is now interrupted
      And the work needs the human
      And the work says that this is happening now: "Was running Bash docker build . when the server stopped. Run it again?"
      And 0 agents run

    Scenario: Once it is resumed, the agent is told which command that was
      Given work whose agent is on the step "Implement"
      And that agent is running the command "docker build ."
      And T-Flow restarted
      When the human resumes the work
      Then the work is now working
      And the work says that it was taken up again after a restart
      And the work says nothing of the command "docker build ."
      And the last thing its agent was told contains each of these:
        | The T-Flow server stopped while you were running: Bash docker build . |
        | check what it left behind, run it again if it is still needed         |
        | carry on with "Implement"                                             |

    Scenario: What an agent did at a gate, to answer the human, leaves no message waiting
      Given work that waits at the gate "Approve the plan"
      And the human wrote "Why Redis?" to the agent, which read it
      And that agent is running the command "cat src/limiter.ts"
      And T-Flow restarted
      When the human writes "And why now?" to the agent
      Then its agent has read these messages of the human:
        | Why Redis?   |
        | And why now? |
      And the work still waits at the gate "Approve the plan", in cycle 1
