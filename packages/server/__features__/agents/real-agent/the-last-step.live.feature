Feature: A real agent that finishes the last step of its work makes room for the next

  Its handover is a call that waits until T-Flow has ended this very agent.

  Scenario: Both pieces of work are done, one after the other, and their worktrees are gone
    Given there is room for 1 agent at once
    And a real agent at work on "Say hello", by the flow "Finish"
    When the human adds "Say hello again", by the flow "Finish"
    Then the work "Say hello" comes to be done
    And the work "Say hello again" comes to be done
    And T-Flow comes to have no worktree
