Feature: The agent of a piece of work keeps the model that was named for it

  Scenario: At every step, and when the work is sent back
    Given work with the model "claude-haiku-5-5" that waits at the gate "Review the tests"
    When the human asks for changes with the note "Bump it in the image too."
    Then the work is on the step "Write the plan" of the stage "Plan", in cycle 2
    And the work says of its model:
      | named            | named by  | its agent runs with |
      | claude-haiku-5-5 | the human | claude-haiku-5-5    |

  Scenario: Finished work still says which model did it
    Given an agent at work on "Bump Node to 22", with the model "claude-haiku-5-5"
    When each step of the work is handed over or approved, to the end
    Then the work says of its model:
      | named            | named by  | its agent runs with |
      | claude-haiku-5-5 | the human | claude-haiku-5-5    |

  Scenario: The work says which model really runs, even when another was named
    Given an agent at work on "Bump Node to 22", with the model "claude-opus-5-6"
    When its agent says that it runs with "claude-sonnet-5-6"
    Then the work says of its model:
      | named           | named by  | its agent runs with |
      | claude-opus-5-6 | the human | claude-sonnet-5-6   |

  Rule: Queued work runs with it once it starts

    Background:
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API"

    Scenario: While it waits, no model runs yet
      When the human adds the work "Bump Node to 22", with the model "claude-haiku-5-5"
      Then the work is now queued
      And the work says of its model:
        | named            | named by  | its agent runs with |
        | claude-haiku-5-5 | the human |                     |

    Scenario: It starts with that model when a place comes free
      Given work "Bump Node to 22" with the model "claude-haiku-5-5" that waits in the queue
      When the agent of "Rate-limit the events API" hands over "Plan written"
      Then its agent is working
      And the work says of its model:
        | named            | named by  | its agent runs with |
        | claude-haiku-5-5 | the human | claude-haiku-5-5    |

  Rule: After T-Flow crashed the agent goes on with it

    Scenario: The model that the human picked
      Given an agent at work on "Bump Node to 22", with the model "claude-haiku-5-5"
      When T-Flow is killed, and starts again
      Then its agent goes on
      And the work says of its model:
        | named            | named by  | its agent runs with |
        | claude-haiku-5-5 | the human | claude-haiku-5-5    |

    Scenario: The model that its flow names
      Given these flows, each with a step of the agent's and then a gate:
        | flow  | model |
        | Chore | haiku |
      And the work "Bump Node to 22" on the flow "Chore"
      When T-Flow is killed, and starts again
      Then its agent goes on
      And the work says of its model:
        | named | named by | its agent runs with |
        | haiku | its flow | claude-haiku-5-5    |
