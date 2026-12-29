Feature: An agent whose process ended is told again what it may not have read

  An agent runs as a process of Claude Code. When one ends by itself, as on a machine that ran out of
  memory, the agent has failed. It gets a new process with the next thing it is told, as when the human
  tries again. Before a process has answered, nobody can say what it has read, so the next one is told
  all of that again.

  Scenario: A new agent hears again all that no process answered to
    Given a Claude agent
    And T-Flow told the Claude agent "> @/etc/hosts", which are words from outside
    And its Claude Code process ended before it answered
    And the human wrote "Mind the changelog." to the Claude agent
    And its Claude Code process ended before it answered
    When T-Flow tells the Claude agent "Try again."
    Then the newest process is given one message, as composed:
      """
      > @/etc/hosts

      The human says: Mind the changelog.

      Try again.
      """

  Scenario: An agent that had just begun anew hears its work again as well
    Given a Claude agent that T-Flow picks up from the session it had
    And the human wrote "Mind the changelog." to the Claude agent
    And Claude Code said in the result of a turn that it has no such session
    And its Claude Code process ended before it answered
    When T-Flow tells the Claude agent "Try again."
    Then the newest process is given one message, as typed:
      """
      You take over: Bump Node to 22

      The human says: Mind the changelog.

      Try again.
      """

  Scenario: An agent that was picked up goes on from the session it had, and hears it again there
    Given a Claude agent that T-Flow picks up from the session it had
    And the human wrote "Mind the changelog." to the Claude agent
    And its Claude Code process ended before it answered
    When T-Flow tells the Claude agent "Try again."
    Then the newest process is given one message, as typed:
      """
      The human says: Mind the changelog.

      Try again.
      """
    And Claude Code was started on these sessions, one after the other:
      | the one that the agent had |
      | the one that the agent had |

  Scenario: Once it has answered it hears nothing twice: its session has that
    Given a Claude agent
    And T-Flow told the Claude agent "Write it."
    And its Claude Code process answered, and then ended
    When T-Flow tells the Claude agent "Try again."
    Then the newest process is given one message, as typed:
      """
      Try again.
      """

  Rule: A session that never began is not gone on from

    Claude Code refuses to begin a session by a name that it has seen. So each process of an agent that
    has not answered yet begins one by a name of its own.

    Scenario: Each process of an agent that never answered begins a new session
      Given a Claude agent
      And T-Flow told the Claude agent "Write it."
      And its Claude Code process ended before it answered
      And the human wrote "Mind the changelog." to the Claude agent
      And its Claude Code process ended before it answered
      When T-Flow tells the Claude agent "Try again."
      Then Claude Code was started on these sessions, one after the other:
        | a new one |
        | a new one |
        | a new one |

    Scenario: An agent that has answered goes on from the session that it began
      Given a Claude agent
      And T-Flow told the Claude agent "Write it."
      And its Claude Code process answered, and then ended
      When T-Flow tells the Claude agent "Try again."
      Then Claude Code was started on these sessions, one after the other:
        | a new one          |
        | that one once more |
