Feature: The board shows the work in sections

  "Needs you" is what waits on the human, "In flight" what the agents have, and "Done today" what was
  finished today.

  Scenario: Each section says how many rows it has, in two digits
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    And an agent at work on "Bump Node to 22"
    And work "Fix timezone drift" that was finished
    When the human opens the board
    Then the board has these sections, from the top:
      | Needs you  | 02 |
      | In flight  | 01 |
      | Done today | 01 |

  Scenario: A section with nothing in it is not there
    Given an agent at work on "Bump Node to 22"
    When the human opens the board
    Then the board has these sections, from the top:
      | In flight | 01 |

  Scenario: What has waited longest on the human is first, whichever was added first
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the agent of "CSV export for the delivery log" handed over "Plan written"
    And the agent of "Rate-limit the events API" handed over "Plan written"
    When the human opens the board
    Then the board shows under "Needs you", from the top:
      | CSV export for the delivery log |
      | Rate-limit the events API       |

  Rule: Finished work is folded away

    Background:
      Given an agent at work on "Rate-limit the events API"
      And work "Bump Node to 22" that was finished
      And the human is on the board

    Scenario: Until the human unfolds it, only its heading is there
      Then the board has these sections, from the top:
        | In flight  | 01 |
        | Done today | 01 |
      And no row is to be seen under "Done today"

    Scenario: Unfolded, each piece of work is one line, with how many cycles it took
      When the human unfolds "Done today"
      Then "Done today" has these rows, from the top:
        | title           | mark |
        | Bump Node to 22 | Done |
      And all of the row "Bump Node to 22" is on one line
      And the row "Bump Node to 22" contains the words "1 cycle"
      And the row "Bump Node to 22" does not contain the word "described"
