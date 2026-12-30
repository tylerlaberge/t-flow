Feature: An agent that lost its session hears a message at a gate with the work told anew

  T-Flow restarted while the work waits for the human, and Claude Code does not have the session any more.

  Scenario: It is told what the work is, and that it waits for the human, and is not given their step
    Given work "Rate-limit the events API" that waits at the gate "Merge"
    And T-Flow restarts
    When the human writes "Is the changelog in it?" to the agent
    And its agent finds its session gone, and begins a new one
    Then the last thing its agent was told contains each of these:
      | You take over work that was begun in another session |
      | You are working on: Rate-limit the events API        |
      | The work waits for the human now, at "Merge · Merge" |
    And the last thing its agent was told does not contain "Your step now"
