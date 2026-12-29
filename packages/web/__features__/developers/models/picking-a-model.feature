Feature: The human picks the model of new work in the Add work form

  The form has a list of the models that Claude Code offers. Its first line stands for picking none, and says
  which model that comes to: the one of the flow, or else the default.

  Rule: The default is what Claude Code picks by itself, unless the settings name one

    Scenario: Every model is listed by its name, after the default, which is picked
      When the human is in the Add work form
      Then the form offers these models:
        | Default: Opus 5.6 |
        | Opus 5.6          |
        | Sonnet 5.6        |
        | Haiku 5.5         |
        | Opus 5.5          |
      And the model that is picked is "Default: Opus 5.6"

    Scenario: The settings name the default
      Given the settings name the model "claude-sonnet-5-6"
      When the human is in the Add work form
      Then the model that is picked is "Default: Sonnet 5.6"

    Scenario: Claude Code did not say which models there are: work can be started all the same
      Given Claude Code did not say which models there are
      And the human is in the Add work form
      And the form offers these models:
        | Default |
      And the human described the work as "Rate-limit the events API"
      When the human starts the work
      Then "In flight" has the row "Rate-limit the events API", which says "Agent"

  Rule: What the human picks is for that work alone

    Background:
      Given the human is in the Add work form

    Scenario: The work runs with the model that they picked
      Given the human picked the model "Haiku 5.5"
      And the human described the work as "Bump Node to 22"
      When the human starts the work
      Then the row "Bump Node to 22" names the model "Haiku 5.5"
      And the human asked for the model "claude-haiku-5-5" for that work

    Scenario: Left alone, the form asks for no model
      Given the human described the work as "Rate-limit the events API"
      When the human starts the work
      Then "In flight" has the row "Rate-limit the events API", which says "Agent"
      And nobody asked for a model for that work

    Scenario: The next time the form has the default again
      Given the human picked the model "Haiku 5.5"
      And the human described the work as "Bump Node to 22"
      When the human started the work, and opened the form again
      Then the model that is picked is "Default: Opus 5.6"

  Rule: On a flow that names a model, the first line is the model of the flow

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow    | model | default |
        | Feature |       | yes     |
        | Chore   | haiku |         |
      And the human is in the Add work form

    Scenario: The first line follows the flow that is picked
      When the human picks the flow "Chore"
      Then the model that is picked is "The flow’s: Haiku 5.5"

    Scenario: It is the default again on a flow that names none
      Given the human picked the flow "Chore"
      When the human picks the flow "Feature"
      Then the model that is picked is "Default: Opus 5.6"

    Scenario: The work runs with a model that is picked in the place of the flow's
      Given the human picked the flow "Chore"
      And the human picked the model "Sonnet 5.6"
      And the human described the work as "Bump Node to 22"
      When the human starts the work
      Then the row "Bump Node to 22" names the model "Sonnet 5.6"

    Scenario: A model that is picked by hand stays picked when the flow is changed
      Given the human picked the model "Sonnet 5.6"
      When the human picks the flow "Chore"
      Then the model that is picked is "Sonnet 5.6"
