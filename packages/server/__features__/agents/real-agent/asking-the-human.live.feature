Feature: A real agent asks the human, and goes on with the answer

  Rule: What the flow has it ask, it asks

    Scenario Outline: Under "permissions: <setting>" it asks its question, and uses the answer
      Given agents run under the setting "permissions: <setting>"
      And a real agent at work on "Pick a color", by the flow "Ask"
      And the real agent asked the human something
      And the human is asked the question "Which color?", with these answers:
        | Red  |
        | Blue |
      And the human answered with the option "Blue"
      When the real agent has come to the gate "Check the color"
      Then the file "color.txt" of its worktree has "Blue" in it

      Examples:
        | setting      |
        | accept-edits |
        | auto         |

  Rule: It asks before it runs a command, unless Claude Code can tell that it is harmless

    Scenario: Under "accept-edits" the command runs once the human has allowed it
      Given agents run under the setting "permissions: accept-edits"
      And a real agent at work on "Run a command", by the flow "Command"
      And the real agent asked the human something
      And the human is asked to allow a call that has "sleep 20" in it
      And the human answered with the option "Allow once"
      When the real agent has come to the gate "Check the result"
      Then the file "done.txt" of its worktree has "finished" in it

    Scenario: Under "auto" the command runs, and the human is asked nothing
      Given agents run under the setting "permissions: auto"
      And a real agent at work on "Run a command", by the flow "Command"
      When the real agent works no longer
      Then the work waits at the gate "Check the result", in cycle 1
      And the handoff to judge is "command run"
      And the human was asked nothing in the session
      And the file "done.txt" of its worktree has "finished" in it
