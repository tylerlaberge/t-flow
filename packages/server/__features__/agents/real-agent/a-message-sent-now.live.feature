Feature: A real agent drops its command for a message that the human sends now

  Scenario: The command is cut off, and the agent does what the message says
    Given agents run under the setting "permissions: bypass", which was allowed at the start
    And a real agent at work on "Run a command", by the flow "Command"
    And the real agent is in the middle of a command that has "sleep 20" in it
    And the human wrote 'Do not run that command again. Write the word pelican to bird.txt, then hand the step over with the title "bird written".' to the agent, which cannot read it yet
    When the human sends the one message that waits now
    Then that message was read at once
    And the session shows the command that has "sleep 20" in it as interrupted
    When the real agent has come to the gate "Check the result"
    Then the handoff to judge is "bird written"
    And the file "bird.txt" of its worktree says "pelican", and nothing else
    And there is no file "done.txt" in its worktree, which that command writes at its end
