Feature: T-Flow shows how full the context of an agent is

  The context is what a model has before it at once: up to 200,000 tokens here. Claude Code can say how full it is
  whenever the model has answered, with no call to the model.

  Background:
    Given a Claude agent at work, under the setting "permissions: auto"
    And its context holds 20000 of 200000 tokens

  Scenario: It is shown in the middle of a turn already
    When the model answers in the middle of its turn
    Then T-Flow was told that the context holds, one after the other:
      | 20000 of 200000 |

  Scenario Outline: <when>
    Given the model answered in the middle of its turn
    And its context holds 21000 of 200000 tokens
    When the model answers in the middle of its turn, <seconds> seconds later
    Then T-Flow was told <times> times how full the context is

    Examples:
      | when                                             | seconds | times |
      | It is not asked for again within fifteen seconds | 14      | 1     |
      | It is asked for again after fifteen seconds      | 15      | 2     |

  Scenario: It is always shown at the end of a turn, however soon that comes
    Given the model answered in the middle of its turn
    And its context holds 25000 of 200000 tokens
    When its turn ends having read all that it was told
    Then T-Flow was told that the context holds, one after the other:
      | 20000 of 200000 |
      | 25000 of 200000 |

  Scenario: It is told once while it has not moved
    Given the model answered in the middle of its turn
    When its turn ends having read all that it was told
    Then T-Flow was told that the context holds, one after the other:
      | 20000 of 200000 |

  Scenario: It stands as it was when Claude Code cannot say, as when the process has just ended
    Given the model answered in the middle of its turn
    And Claude Code cannot say any more how full the context is
    When its turn ends having read all that it was told
    Then T-Flow was told that the context holds, one after the other:
      | 20000 of 200000 |
