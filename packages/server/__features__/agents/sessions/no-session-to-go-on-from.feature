Feature: An agent without its session begins a new one, and is told its work first

  A session is what Claude Code remembers of an agent. An agent that T-Flow picks up, as after a
  restart, goes on from the session it had. Claude Code keeps one for the folder that the agent was in,
  and not for ever, so it may not have it any more. A new session knows nothing of the work.

  In these scenarios the agent's work, as T-Flow tells it from the start, is "You take over: Bump Node
  to 22".

  Rule: The agent goes on in a new session

    Background:
      Given a Claude agent that T-Flow picks up from the session it had

    Scenario Outline: When Claude Code says <how> that it has no such session, a new one begins
      When T-Flow tells the Claude agent "Your worktree was made anew."
      And Claude Code says <how> that it has no such session
      Then Claude Code was started on these sessions, one after the other:
        | the one that the agent had |
        | a new one                  |
      And the new session is given one message, as typed:
        """
        You take over: Bump Node to 22

        Your worktree was made anew.
        """
      And T-Flow is told that the agent began anew with "You take over: Bump Node to 22", and nothing else
      And what T-Flow stores of the agent is the new session, with nothing that the old one had cost

      Examples:
        | how                            |
        | in the result of a turn        |
        | in the last words of a process |

    Scenario: An agent that was stopped meanwhile begins nothing by itself
      When T-Flow tells the Claude agent "> @/etc/hosts", which are words from outside
      And T-Flow stops the Claude agent
      And Claude Code says in the last words of a process that it has no such session
      Then Claude Code was started on these sessions, one after the other:
        | the one that the agent had |

    Scenario: What it is told next begins the new session, with all that it has not read yet
      Given T-Flow told the Claude agent "> @/etc/hosts", which are words from outside
      And T-Flow stopped the Claude agent
      And Claude Code said in the last words of a process that it has no such session
      When the human writes "Go on." to the Claude agent
      Then the new session is given one message, as composed:
        """
        You take over: Bump Node to 22

        > @/etc/hosts

        The human says: Go on.
        """

  Rule: It begins anew once, and not over and over

    Scenario Outline: When Claude Code says the same of the new session, <how>, the agent has failed
      Given a Claude agent that T-Flow picks up from the session it had
      And T-Flow told the Claude agent "Go on."
      And Claude Code said <how> that it has no such session
      When Claude Code says <how> that it has no such session
      Then T-Flow is told that the Claude agent failed, with "<words>" in it
      And Claude Code was started on these sessions, one after the other:
        | the one that the agent had |
        | a new one                  |

      Examples:
        | how                            | words                                          |
        | in the result of a turn        | Claude Code has lost the session of this agent |
        | in the last words of a process | No conversation found with session ID          |

  Rule: An agent that T-Flow has ended begins nothing any more

    Another agent may be on the work by then, as when the worktree of this one was deleted.

    Scenario: It learns only once it is ended that it has no session
      Given a Claude agent that T-Flow picks up from the session it had, while T-Flow is slow to take in what it reports
      And T-Flow told the Claude agent "Go on."
      And Claude Code began a turn with the model "claude-opus-5-6"
      And Claude Code said in the result of a turn that it has no such session
      When T-Flow ends the Claude agent, and then takes in what it had reported
      Then Claude Code was started on these sessions, one after the other:
        | the one that the agent had |
      And T-Flow is told of the agent that it runs with "claude-opus-5-6", and nothing else
      And what T-Flow stores of the agent is still the session that it had

  Rule: The work it is told is the work as it stands then

    Scenario: An agent that was picked up long ago is told the step that its work is on now
      Given an agent that T-Flow picked up while its work was on the step "Write it"
      When its work goes on to the step "Check it"
      Then that agent would now be told of its work "Your step now: Check it"
