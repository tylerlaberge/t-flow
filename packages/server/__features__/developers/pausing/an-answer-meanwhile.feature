Feature: What the human answers while the work is held back is kept with it

  An answer sets no agent going where the human has paused it, or where there is no place for it. The agent
  has it as soon as it goes on.

  Scenario: The human answers an agent that they paused, and resumes it then
    Given work whose agent is on the step "Write the plan"
    And that agent asks "Per key or per project?", to be answered with "Per key" or "Per project"
    And that agent is paused
    When the human answers with the option "Per key"
    Then the work is now paused
    And 0 agents run
    And the session has the answer "Per key" to it
    When the human resumes the work
    Then the work is now working
    And no question is open
    And its agent goes on

  Scenario: The human answers while the work waits in the queue with its question
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And that agent asks "Per key or per project?", to be answered with "Per key" or "Per project"
    And that agent is paused
    And the human left room for only 1 agent at once, and T-Flow restarted
    And the human resumed the work
    And the work is now queued
    When the human answers with the option "Per key"
    Then the work is now queued
    And 1 agent runs
    And the session has the answer "Per key" to it
    When the human pauses the work "Rate-limit the events API"
    Then the work is now working
    And no question is open
    And its agent goes on

  Scenario: The agent gets the answer once, and after another pause it is told to carry on
    Given work whose agent is on the step "Write the plan"
    And that agent asks "Per key or per project?", to be answered with "Per key" or "Per project"
    And that agent is paused
    And the human answered with the option "Per key"
    And the human resumed the work
    And the human paused the work
    When the human resumes the work
    Then the work is now working
    And the last thing its agent was told contains each of these:
      | The human paused you, and has now resumed you. |
      | Carry on with "Write the plan"                 |
