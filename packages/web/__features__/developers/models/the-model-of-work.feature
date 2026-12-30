Feature: The app shows which model the agent of each piece of work runs with

  Rule: Each row of the board names it

    Scenario: The row names the model that its agent runs with
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Bump Node to 22", with the model "claude-haiku-5-5"
      When the human opens the board
      Then the row "Rate-limit the events API" names the model "Opus 5.6"
      And the row "Bump Node to 22" names the model "Haiku 5.5"

    Scenario: It follows the agent to another model while the page is open
      Given an agent at work on "Rate-limit the events API"
      And the human is on the board
      And the row "Rate-limit the events API" names the model "Opus 5.6"
      When its agent says that it runs with "claude-sonnet-5-6"
      Then the row "Rate-limit the events API" names the model "Sonnet 5.6", and "Opus 5.6" no more

    Scenario: A model that is not on the list goes by its id
      Given an agent at work on "Bump Node to 22", with the model "claude-next-9"
      When the human opens the board
      Then the row "Bump Node to 22" names the model "claude-next-9"

    Scenario: Queued work names the one that it will start with
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API"
      And work "Bump Node to 22" with the model "claude-haiku-5-5" that waits in the queue
      And work "CSV export for the delivery log" that waits in the queue
      When the human opens the board
      Then the row "Bump Node to 22" names the model "Haiku 5.5"
      And the row "CSV export for the delivery log" names the model "Opus 5.6"

  Rule: The details of the work say who named it too

    Scenario: Nobody did, so Claude Code picked
      Given an agent at work on "Rate-limit the events API"
      When the human opens the details of the work
      Then the details have these facts:
        | Model | Opus 5.6 Claude Code’s default |

    Scenario: The human picked it for this work
      Given an agent at work on "Bump Node to 22", with the model "claude-haiku-5-5"
      When the human opens the details of the work
      Then the details have these facts:
        | Model | Haiku 5.5 picked for this work |

    Scenario: The flow names it
      Given these flows, each with a step of the agent's and then a gate:
        | flow  | model |
        | Chore | haiku |
      And the work "Bump Node to 22" on the flow "Chore"
      When the human opens the details of the work
      Then the details have these facts:
        | Model | Haiku 5.5 named by the flow |

    Scenario: The settings name it
      Given the settings name the model "claude-sonnet-5-6"
      And an agent at work on "Rate-limit the events API"
      When the human opens the details of the work
      Then the details have these facts:
        | Model | Sonnet 5.6 named in settings.yaml |

    Scenario: The agent runs with another than was asked for
      Given an agent at work on "Bump Node to 22", with the model "claude-opus-5-6"
      And its agent said that it runs with "claude-sonnet-5-6"
      When the human opens the details of the work
      Then the details have these facts:
        | Model | Sonnet 5.6 Opus 5.6 was asked for |

  Rule: The Flows view says which model a flow names

    Scenario: Of one that names none it says nothing
      Given these flows, each with a step of the agent's and then a gate:
        | flow    | model | default |
        | Feature |       | yes     |
        | Chore   | haiku |         |
      When the human opens the Flows view
      Then the Flows view says "Runs with Haiku 5.5" of the flow "Chore"
      And the Flows view does not say "Runs with" of the flow "Feature"
