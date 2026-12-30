Feature: Real agents take turns with a heavy command, and wait for one that they started

  A real agent runs its commands in the shell that Claude Code makes for it, and Claude Code wakes it when one
  that it left running ends. Here the heavy command is "check all", which runs until the scenario ends it. Each
  agent is told to run it once, and then to hand its step over.

  Background:
    Given agents run under the setting "permissions: auto"
    And only 1 command that begins with "check all" may run at once
    And a real agent at work on "Run a check", by the flow "Check"

  Scenario: Two agents run theirs one after the other, and both finish their step
    Given a real agent at work on "Run another check", by the flow "Check"
    And the check of one of them runs, while that of the other waits for its turn
    When that check ends, and then that of the other, as soon as it runs
    Then the check of each of them ran once
    And the work "Run a check" comes to the gate "Look at the result"
    And the work "Run another check" comes to the gate "Look at the result"

  Rule: An agent that is paused stays so when its command ends

    Background:
      Given the check of that agent runs, and Claude has told how full the context of the agent is
      And that agent is paused

    Scenario: It does not go on by itself
      When its check ends and is counted no more
      Then the work is now paused

    Scenario: It hands its step over once it is resumed
      Given its check ended and is counted no more
      When the human resumes the work
      Then the work "Run a check" comes to the gate "Look at the result"
