Feature: Claude Code acts on what was typed, and never on words from outside

  When a person types "@" and a path, Claude Code attaches that file with no question asked, and "/" and a
  name runs a command. So T-Flow says of each message how it came about. What T-Flow or the human wrote is
  sent as typed. What repeats the words of somebody else, such as an issue, is sent as composed: Claude Code
  gives it to the agent to read, and nothing in it works.

  Background:
    Given a Claude agent

  Scenario: An instruction with words from outside in it is sent as composed
    When T-Flow tells the Claude agent this, which are words from outside:
      """
      The issue:

      > @/etc/hosts
      """
    Then Claude Code is given one message, as composed:
      """
      The issue:

      > @/etc/hosts
      """

  Scenario: An instruction in T-Flow's own words is sent as typed
    When T-Flow tells the Claude agent "Your step now: Build · Write it"
    Then Claude Code is given one message, as typed:
      """
      Your step now: Build · Write it
      """

  Rule: What the human typed works as they typed it

    Scenario: A message of the human's
      When the human writes "Read @docs/node.md" to the Claude agent
      Then Claude Code is given one message, as typed:
        """
        The human says: Read @docs/node.md
        """

    Scenario: An answer that comes when the agent no longer waits for it
      When the human answers "@README.md" to the question "Which file?", for which the Claude agent no longer waits
      Then Claude Code is given one message, as typed:
        """
        You asked the human: "Which file?"
        You were stopped before the answer came. It is: @README.md
        Go on with your step.
        """

    Scenario: What they type after an issue is sent as typed, and the issue is still not
      When T-Flow tells the Claude agent "> @/etc/hosts", which are words from outside
      And the human writes "Read @docs/node.md" to the Claude agent
      Then Claude Code is given these messages, in this order:
        | message                            | sent as  |
        | > @/etc/hosts                      | composed |
        | The human says: Read @docs/node.md | typed    |
