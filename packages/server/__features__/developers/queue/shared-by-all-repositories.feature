Feature: The agents of all repositories share what a machine and a Claude plan have

  Here quietloop/ledger is another repository on the board than quietloop/switchyard, where T-Flow is started.

  Scenario: The places to run in: the work of one repository waits behind that of another, oldest first
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "Round half to even in the trial balance" in quietloop/ledger, which waits in the queue
    And work "Bump Node to 22" that waits in the queue
    Then all work stands like this:
      | work                                    | state   | place in the queue |
      | Rate-limit the events API               | working |                    |
      | Round half to even in the trial balance | queued  | 1                  |
      | Bump Node to 22                         | queued  | 2                  |
    When the agent of "Rate-limit the events API" hands over "Plan written"
    Then all work stands like this:
      | work                                    | state   | place in the queue |
      | Rate-limit the events API               | waiting |                    |
      | Round half to even in the trial balance | working |                    |
      | Bump Node to 22                         | queued  | 1                  |

  Scenario: The turns of heavy commands
    Given only 1 command that begins with "check all" may run at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
    And the agent of "Rate-limit the events API" is running "check all unit"
    When the agent of "Round half to even in the trial balance" starts "check all types"
    Then 1 of 1 heavy commands runs, and 1 waits
    And the check "unit" runs, and no other
    When the check "unit" ends
    Then the check "types" runs, and no other

  Scenario: The limits of the Claude plan: once an agent reaches one, none is started in any repository
    Given an agent at work on "Rate-limit the events API"
    And quietloop/ledger is on the board too
    And that agent reached the 5-hour limit, which resets in 3 hours
    When the human adds the work "Round half to even in the trial balance" in "ledger", and names no flow
    Then the work is of the repository "ledger"
    And the work is now queued
    And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."
