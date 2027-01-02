Feature: The log is told which work an error is about, where whoever tells it knows

  The app leads from the error to that work.

  Scenario: An agent that cannot be ended
    Given agents that cannot be ended, since they are gone already
    And T-Flow told the agent of "work-1": "Merge it."
    When T-Flow ends the agent of "work-1"
    Then the log of the agents is told that this is about "work-1"

  Scenario: A report of a Claude agent that T-Flow cannot take in
    Given a Claude agent at work on "work-1", and a T-Flow that fails at whatever it says
    When the Claude agent says "The guard is in."
    Then the log is told "T-Flow could not take in what a Claude agent reported.", about "work-1"

  Scenario: Work that an earlier server left and that cannot be taken up
    Given an earlier server left the work "Bump Node to 22", with the id "work-1", and T-Flow fails at taking it up
    When T-Flow takes up what was left
    Then the log of that is told of these errors, in this order:
      | message                                                            | about  |
      | The work an earlier server left could not all be taken up at once. |        |
      | "Bump Node to 22" could not be taken up.                           | work-1 |

  Scenario: A heavy command that asks for its turn, and T-Flow fails at that
    When a heavy command of the work "work-1" asks for its turn, and T-Flow fails at looking for the work
    Then the log of the server is told "T-Flow failed to answer a request.", about "work-1"
