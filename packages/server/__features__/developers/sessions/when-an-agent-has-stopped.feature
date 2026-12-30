Feature: T-Flow hears when an agent has stopped

  An agent works in turns. One begins when it is told something, and ends when it has nothing more to do
  or to say. An agent that ends its turn and has not handed its step over has stopped: T-Flow then asks
  the human to reply to it. Not every end of a turn is such a stop.

  Background:
    Given a Claude agent
    And T-Flow told the Claude agent "Write the plan."
    And its turn began

  Rule: An agent has stopped when its turn ends and it has read all that it was told

    Scenario: The turn that it was asked for is no news while it runs
      Then T-Flow is told nothing of its turns

    Scenario: Once that turn ends, the agent has stopped
      When its turn ends having read all that it was told
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped |

    Scenario: While it has yet to read something, it goes on to that
      Given T-Flow told the Claude agent "Mind the changelog."
      When its turn ends having read only "Write the plan."
      Then T-Flow is told nothing of its turns

    Scenario: Once it has read that too, it has stopped
      Given T-Flow told the Claude agent "Mind the changelog."
      And its turn ended having read only "Write the plan."
      When its turn ends having read all that it was told
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped |

  Rule: When T-Flow itself stopped the agent, as when the human pauses it, the end of the turn is no news

    Background:
      Given T-Flow stopped the Claude agent

    Scenario: Claude Code is asked to end the turn, and T-Flow is told nothing when it does
      When its turn ends having read all that it was told
      Then Claude Code was asked 1 time to end a turn
      And T-Flow is told nothing of its turns

    Scenario: The turn after that is as any other
      Given its turn ended having read all that it was told
      And T-Flow told the Claude agent "Carry on."
      When its turn ends having read all that it was told
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped |

    Scenario: An agent that was told more meanwhile goes on to that, and stops after it
      Given T-Flow told the Claude agent "Carry on."
      And its turn ended having read only "Write the plan."
      When its turn ends having read all that it was told
      Then T-Flow is told this of its turns, and nothing else:
        | it stopped |

  Rule: An agent whose turn has ended has none to cut short

    Scenario: Claude Code is asked for nothing when T-Flow stops an agent that rests
      Given its turn ended having read all that it was told
      When T-Flow stops the Claude agent
      Then Claude Code was asked 0 times to end a turn

    Scenario: It is asked when the agent went on to something more
      Given T-Flow told the Claude agent "Mind the changelog."
      And its turn ended having read only "Write the plan."
      When T-Flow stops the Claude agent
      Then Claude Code was asked 1 time to end a turn
