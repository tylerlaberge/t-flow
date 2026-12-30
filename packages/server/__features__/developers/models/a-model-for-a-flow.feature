Feature: A flow can name the model of its work

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow    | model | default |
      | Feature |       | yes     |
      | Chore   | haiku |         |

  Scenario: T-Flow says of each flow which model it names, or that it names none
    Then the flows name these models:
      | flow    | model |
      | Feature |       |
      | Chore   | haiku |

  Scenario: Once the flow names another, new work runs with that, and the work before it keeps its own
    Given the work "Bump Node to 22" on the flow "Chore"
    And the human changed the model of the flow "Chore" to "sonnet" in the flows file
    When the human adds the work "Tidy the changelog" to the flow "Chore"
    Then the agent of "Tidy the changelog" runs with the model "claude-sonnet-5-6"
    And the agent of "Bump Node to 22" runs with the model "claude-haiku-5-5"

  Scenario: A name that is left empty makes the file invalid, and the problem says where
    When the human saves the flows file like this:
      """
      flows:
        chore:
          name: Chore
          model: ''
          stages:
            - { name: Work, steps: [{ by: agent, name: Do the chore, guidance: Do it. }] }
      """
    Then T-Flow says that "~/.t-flow/flows.yaml is not valid."
    And the problems of the flows file are:
      | flows.chore.model: must name a model in one word, such as opus or claude-opus-5-6 |
