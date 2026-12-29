Feature: The human pauses an agent, and resumes it

  Paused work holds no place. It goes on once the human resumes it.

  Scenario: The agent stops, and gives up its place
    Given work whose agent is on the step "Write the plan"
    When the human pauses the work
    Then the work is now paused
    And 0 agents run
    And its agent does nothing any more

  Scenario: An agent that is resumed is told that it was paused, and carries on
    Given work whose agent is on the step "Write the plan"
    And that agent is paused
    When the human resumes the work
    Then the work is now working
    And 1 agent runs
    And the last thing its agent was told contains each of these:
      | The human paused you, and has now resumed you. |
      | Carry on with "Write the plan"                 |

  Scenario: An agent that had asked goes back to asking, and is told nothing new
    Given work whose agent is on the step "Write the plan"
    And that agent asks "Per key or per project?", to be answered with "Per key" or "Per project"
    And that agent is paused
    When the human resumes the work
    Then its agent still asks "Per key or per project?"
    And its agent was told 1 thing in all

  Scenario: Where its place has gone to other work, the work queues
    Given there is room for 1 agent at once
    And work "Rate-limit the events API" whose agent is paused
    And an agent at work on "CSV export for the delivery log"
    When the human resumes the work "Rate-limit the events API"
    Then the work "Rate-limit the events API" is number 1 in the queue
    And the work "CSV export for the delivery log" is now working

  Rule: Only an agent that is at work can be paused, and only work that is held back can be resumed

    Scenario: At a gate there is no agent to pause
      Given work that waits at the gate "Approve the plan"
      When the human pauses the work
      Then the request is refused with status 409 and the code "not_running"
      And the work still waits at the gate "Approve the plan", in cycle 1

    Scenario: Work whose agent is at it cannot be resumed
      Given work whose agent is on the step "Write the plan"
      When the human resumes the work
      Then the request is refused with status 409 and the code "not_paused"
      And its agent is working
