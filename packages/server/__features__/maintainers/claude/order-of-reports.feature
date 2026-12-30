Feature: What an agent reports is taken in in the order in which it happened

  T-Flow hears of an agent on two ways. Claude Code tells what the agent says and does, one message after the
  other. And when the agent calls a tool of T-Flow's own, as it does to hand its step over, that call comes to
  T-Flow straight away. So a call may be there before the message that tells of it.

  Scenario: A quick report waits for a slow one that came before it
    Given the report "a slow one" came, and takes a while to be taken in
    When the report "a quick one after it" comes
    Then these reports were taken in, in this order:
      | a slow one           |
      | a quick one after it |

  Scenario: A report that is refused does not hold up the next one
    Given the report "a refused one" came, and is refused
    When the report "the one after it" comes
    Then these reports were taken in, in this order:
      | the one after it |
    And whoever made "a refused one" is told that it was refused

  Scenario: A handover waits until all that the agent said before it is taken in
    Given the agent hands its step over, and T-Flow has not read the message that tells of that call
    When T-Flow reads that the agent said "It works now.", and then the message that tells of that call
    Then these reports were taken in, in this order:
      | It works now. |
      | the handover  |

  Scenario: A handover does not wait where T-Flow has read the message that tells of the call already
    Given T-Flow has read the message that tells of the call with which the agent hands its step over
    When the agent hands its step over
    Then these reports were taken in, in this order:
      | the handover |
