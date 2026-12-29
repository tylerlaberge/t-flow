Feature: The todo list of an agent stands under its session

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: One line says how far the agent is, and opens to the whole list
    Given its agent wrote this todo list:
      | item                           | state   |
      | Add the replay_of column       | done    |
      | Cap a replay at 500 deliveries | current |
      | Update the OpenAPI spec        | pending |
    And the human is on the page of the work
    And the line of the todo list is "Todo 1/3: Cap a replay at 500 deliveries"
    When the human opens the todo list
    Then the todo list has, in this order:
      | Add the replay_of column       |
      | Cap a replay at 500 deliveries |
      | Update the OpenAPI spec        |

  Scenario: Until the agent writes one, there is none
    When the human opens the page of the work
    Then there is no todo list under the session
