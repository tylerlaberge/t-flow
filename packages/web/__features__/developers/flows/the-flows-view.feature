Feature: The Flows view shows the human's flows

  It shows what the flows file holds, and changes nothing there. "On the board" is work that is not done.

  Scenario: It is reached from the top bar
    Given the human is on the board
    When the human follows "Flows" in the top bar
    Then the page has the address "/flows", the title "Flows — T-Flow" and the heading "Flows"
    And the top bar marks "Flows" as the view that is open

  Rule: Every flow is there, with what the human needs to know to pick one

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow          | description                                    | input       | default |
        | One-off task  | For a small task that needs no issue.          | description |         |
        | From an issue | For work that is tracked in an issue.          | link        | yes     |
        | Chore         | For what has to be done, and nobody else does. |             |         |

    Scenario: They are in the order of the file, and the default one is marked
      When the human opens the Flows view
      Then the Flows view has these flows, in this order:
        | One-off task  |
        | From an issue |
        | Chore         |
      And the Flows view says "Default" of the flow "From an issue"
      And the Flows view does not say "Default" of the flow "One-off task"
      And the Flows view does not say "Default" of the flow "Chore"

    Scenario Outline: Of "<flow>" it says what it is for, and what its work is given as
      When the human opens the Flows view
      Then the Flows view says "<for>" of the flow "<flow>"
      And the Flows view says "<takes>" of the flow "<flow>"

      Examples:
        | flow          | for                                            | takes               |
        | One-off task  | For a small task that needs no issue.          | Takes a description |
        | From an issue | For work that is tracked in an issue.          | Takes a link        |
        | Chore         | For what has to be done, and nobody else does. | Takes a description |

    Scenario: It says how much work is on each flow now, and does not count what is finished
      Given the work "Drop the old badge" on the flow "Chore"
      And the work was finished
      And the work "Tidy the changelog" on the flow "One-off task"
      And the work "Bump Node to 22" on the flow "Chore"
      And the work "CSV export for the delivery log" on the flow "Chore"
      When the human opens the Flows view
      Then the Flows view says "2 on the board now" of the flow "Chore"
      And the Flows view says "1 on the board now" of the flow "One-off task"
      And the Flows view says "none on the board now" of the flow "From an issue"
