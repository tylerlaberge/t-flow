Feature: A real agent goes on after the server was killed

  Scenario: One that was in the middle of a command waits for the human, and then finishes its step
    Given agents run under the setting "permissions: bypass", which was allowed at the start
    And a real agent at work on "Run a command", by the flow "Command"
    And the real agent is in the middle of a command that has "sleep 20" in it
    And T-Flow was killed, and started again
    And the work is now interrupted
    And the human resumed the work
    When the real agent has come to the gate "Check the result"
    Then the handoff to judge is "command run"
    And the file "done.txt" of its worktree has "finished" in it

  Scenario: One that had asked still has its question, and goes on once that is answered
    Given a real agent at work on "Pick a color", by the flow "Ask"
    And the real agent asked the human something
    And T-Flow was killed, and started again
    And its agent still asks "Which color?"
    And the human answered with the option "Red"
    When the real agent has come to the gate "Check the color"
    Then the file "color.txt" of its worktree has "Red" in it
