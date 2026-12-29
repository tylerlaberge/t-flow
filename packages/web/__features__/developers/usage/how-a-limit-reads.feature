Feature: A limit of the plan says when it resets, and that it is reached only when all of it is used

  Scenario Outline: One that resets in <hours> hours says "<words>"
    Given a limit of which 10% is used, and which resets in <hours> hours
    Then of its reset it says "<words>"

    Examples:
      | hours | words             |
      | 23    | resets in 23h 00m |
      | 24    | resets in 1d 0h   |
      | 156   | resets in 6d 12h  |

  Rule: Nothing is said of a reset that nobody can count on

    Scenario: It is not known when the limit resets
      Given a limit of which 0% is used, and nobody knows when it resets
      Then it says nothing of its reset
      And it is read out as "0% used"

    Scenario: The moment has passed
      Given a limit of which 90% is used, and which was to reset 1 hour ago
      Then it says nothing of its reset
      And it is read out as "90% used, running low"

  Rule: It is reached only at the whole of it

    Scenario: Just before, it still says how much is used
      Given a limit of which 99.6% is used, and which resets in 1 hour
      Then it reads "99%"
      And it is drawn as one that runs low

    Scenario: At the whole of it
      Given a limit of which 100% is used, and which resets in 1 hour
      Then it reads "limit reached"
      And it is drawn as one that is reached
      And it is read out as "100% used, limit reached, resets in 1h 00m"
