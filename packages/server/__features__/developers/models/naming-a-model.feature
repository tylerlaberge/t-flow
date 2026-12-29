Feature: The human names a model for a piece of work

  Scenario: T-Flow offers those of Claude Code, each by its exact id, its name, and its short name if it has one
    Then T-Flow offers these models, in this order:
      | exact id          | name       | short name |
      | claude-opus-5-6   | Opus 5.6   | opus       |
      | claude-sonnet-5-6 | Sonnet 5.6 | sonnet     |
      | claude-haiku-5-5  | Haiku 5.5  | haiku      |
      | claude-opus-5-5   | Opus 5.5   |            |

  Scenario: Two agents run with two models at once
    Given an agent at work on "Bump Node to 22", with the model "claude-haiku-5-5"
    When the human adds work described as "Move signing secrets to the vault"
    Then the agent of "Bump Node to 22" runs with the model "claude-haiku-5-5"
    And the agent of "Move signing secrets to the vault" runs with the model "claude-opus-5-6"

  Rule: T-Flow says which one work runs with that names none

    Scenario: The one that Claude Code picks by itself
      Then T-Flow says that the default model is "claude-opus-5-6"

    Scenario: The one of the settings, if they name one
      Given the settings name the model "claude-sonnet-5-6"
      Then T-Flow says that the default model is "claude-sonnet-5-6"

  Rule: It can be named in every way that Claude Code understands

    Scenario: By its short name
      When the human adds the work "Bump Node to 22", with the model "haiku"
      Then the work says of its model:
        | named | named by  | its agent runs with |
        | haiku | the human | claude-haiku-5-5    |

    Scenario: By a name that is not offered: Claude Code may know more than it lists
      When the human adds the work "Bump Node to 22", with the model "claude-next-9"
      Then the work says of its model:
        | named         | named by  | its agent runs with |
        | claude-next-9 | the human | claude-next-9       |

  Rule: What cannot be the name of a model is refused, and nothing is added

    Scenario: Spaces alone
      When the human adds the work "Bump Node to 22", with the model "  "
      Then the request is refused with status 400 and the code "invalid_input"
      And there is no work, no branch and no worktree

    Scenario: Several words
      When the human adds the work "Bump Node to 22", with the model "the fast one"
      Then the request is refused with status 400 and the code "invalid_input"
      And there is no work, no branch and no worktree
