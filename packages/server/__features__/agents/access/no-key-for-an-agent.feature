Feature: No agent is given the key of T-Flow

  Whoever has the key can approve what an agent hands over. An agent runs on the same machine, and finds
  T-Flow there. So T-Flow tells it nothing of the key, and gives its shell another, by which a heavy command
  asks for its turn and which opens nothing else.

  Background:
    Given only 1 command that begins with "check all" may run at once

  Scenario: The key is neither in what the agent is told nor in what its shell can read
    Given an agent at work on "CSV export for the delivery log"
    Then the key is in nothing that its agent was told
    And the environment of its shell says which work it is of, and does not hold the key
    And the file that its shell is told of the server is there, and does not hold the key

  Scenario Outline: An agent approves nothing when its shell shows <what>
    Given work "Rate-limit the events API per API key" that waits at the gate "Approve the plan"
    And an agent at work on "CSV export for the delivery log"
    When its agent has its shell approve "Rate-limit the events API per API key", and shows <what>
    Then its shell is answered with the code "no_key"
    And the work "Rate-limit the events API per API key" is now waiting

    Examples:
      | what                             |
      | no key                           |
      | the key for turns                |
      | the key for turns, in the cookie |

  Rule: Its heavy commands take turns all the same

    Scenario: A heavy command gets its turn, with no key of the human's
      Given an agent at work on "CSV export for the delivery log"
      When the agent of "CSV export for the delivery log" starts "check all unit"
      Then the check "unit" runs, and no other

    Scenario: No stranger can ask for a turn
      Given an agent at work on "CSV export for the delivery log"
      When a caller without the key asks for a turn for the command "check all" of the work
      Then the request is refused with status 401 and the code "no_key"
