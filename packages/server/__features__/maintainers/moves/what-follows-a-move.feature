Feature: A move of the work says what is left to do for its agent and its worktree, and in which order

  A move is decided in memory and saved. What it leaves to be done comes after that, in the order in which it
  was decided.

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Scenario: Once the last step is approved, the agent is let go before its worktree is given up
    Given work by itself, that waits at the gate "Judge it"
    And it was approved
    When it is approved
    Then its state is "done"
    And this follows, in this order:
      | its agent is let go      |
      | its worktree is given up |

  Scenario: A pause stops the agent
    Given work by itself, whose agent is on the step "Write it"
    When it is paused
    Then its state is "paused"
    And this follows, in this order:
      | its agent is stopped |

  Scenario: The end of a pause has it told something
    Given work by itself, whose agent is on the step "Write it"
    And it was paused
    When it is resumed
    Then this follows, in this order:
      | its agent is told something |

  Scenario: An answer goes back with what the runtime of the agent knows its question by
    Given work by itself, whose agent is on the step "Write it"
    And its agent asked to be allowed "Write ci.yml", which its runtime knows as "call-7f3a"
    And the human is asked "Write ci.yml", and nothing of what the runtime knows it by
    When the human answers it with "Allow once"
    Then this follows, in this order:
      | its agent is given an answer |
    And its agent is given the answer "Allow once" to "Write ci.yml", which its runtime knows as "call-7f3a"

  Scenario: A message that the human sends now is given to the agent once it is stopped
    Given work by itself, whose agent is on the step "Write it"
    And its agent is in the middle of "pnpm vitest run"
    When the human has it read "Run only the replay tests." now
    Then this follows, in this order:
      | its agent is stopped         |
      | its agent is given a message |

  Scenario: An agent that is in the middle of nothing is given it, and is not stopped
    Given work by itself, whose agent is on the step "Write it"
    When the human has it read "Run only the replay tests." now
    Then this follows, in this order:
      | its agent is given a message |
