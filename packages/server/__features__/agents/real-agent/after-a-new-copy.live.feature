Feature: A real agent still knows what it was told, though its repository was cloned again somewhere else

  Claude Code keeps the session of an agent by the folder that it works in. The new copy is in another, so only a
  real agent can show that Claude Code finds the session from there.

  Scenario: It writes down the word that it was told before the first copy was deleted
    Given the settings leave the worktrees where T-Flow puts them by itself
    And a real agent at work by the flow "Hand over", on this:
      """
      Write a greeting

      Remember this for later, and write it in no file: the code word is PELICAN.
      """
    And the real agent has come to the gate "Check the file"
    And all that is in the worktree of the work was committed
    And every branch of quietloop/switchyard was pushed
    And the human deleted their copy, cloned it again into "work/switchyard" and started T-Flow there
    And the human said that the new copy is the one they had
    And the human asked for changes with the note "Write the code word I gave you at the start into code.txt. If you do not know it, write UNKNOWN."
    And the work has come to fail, since its worktree is gone with the first copy
    And the human retried the work
    When the real agent has come to the gate "Check the file"
    Then the file "code.txt" of its worktree says "PELICAN", and nothing else
