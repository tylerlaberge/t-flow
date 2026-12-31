Feature: The board sorts work by whose turn it is

  Scenario: "Needs you" holds what waits on the human, the longest wait first
    Given this work, which waits on the human:
      | work   | state   | minutes it has waited |
      | Gate   | waiting | 5                     |
      | Failed | failed  | 20                    |
      | Asking | asking  | 1                     |
    When the board sorts it
    Then "Needs you" lists, from the top:
      | Failed |
      | Gate   |
      | Asking |

  Scenario: "In flight" keeps the order in which work was added, whatever each agent is doing
    Given this work, in the order in which it was added:
      | work    | state   |
      | Working | working |
      | Queued  | queued  |
      | Paused  | paused  |
    When the board sorts it
    Then "In flight" lists, from the top:
      | Working |
      | Queued  |
      | Paused  |
    And "Needs you" lists nothing

  Scenario: Work changes its section when the turn changes hands
    Given this work, in the order in which it was added:
      | work           | state   |
      | One of several | working |
      | Handed over    | working |
    When "Handed over" comes to wait on the human
    And the board sorts it
    Then "In flight" lists, from the top:
      | One of several |
    And "Needs you" lists, from the top:
      | Handed over |

  Scenario: Finished work is under "Done today" when it ended today, and with the earlier work if not
    Given work "Yesterday" that was finished 30 hours before noon
    And work "Just done" that was finished 1 minute before noon
    When the board sorts it at noon
    Then "Done today" lists, from the top:
      | Just done |
    And the work that was done earlier is, from the top:
      | Yesterday |
    And "In flight" lists nothing

  Scenario: The board knows what today is from the first moment, before its clock has moved
    Given work "Just done" that was finished 1 minute before noon
    When the app is opened at noon, and the board sorts it at once
    Then "Done today" lists, from the top:
      | Just done |
