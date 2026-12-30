Feature: The models that the human can pick from are those that Claude Code offers

  Claude Code lists what it offers the account that is signed in. The first entry is what it uses when nobody
  names a model. The newest model of each kind is listed by a short name, such as "opus", and an older one by
  its exact id. T-Flow lists each model once, by its exact id, which always means the same model.

  Background:
    Given Claude Code offers the account these models:
      | listed as       | exact id          | name                  |
      | default         | claude-opus-5-6   | Default (recommended) |
      | opus            | claude-opus-5-6   | Opus 5.6              |
      | sonnet          | claude-sonnet-5-6 | Sonnet 5.6            |
      | haiku           | claude-haiku-5-5  | Haiku 5.5             |
      | claude-opus-5-5 | claude-opus-5-5   | Opus 5.5              |

  Scenario: Each is there once, with its short name if it has one, and the default is no model of its own
    Then the human can pick from these models, in this order:
      | exact id          | name       | short name |
      | claude-opus-5-6   | Opus 5.6   | opus       |
      | claude-sonnet-5-6 | Sonnet 5.6 | sonnet     |
      | claude-haiku-5-5  | Haiku 5.5  | haiku      |
      | claude-opus-5-5   | Opus 5.5   |            |

  Rule: The default is what Claude Code would use when nobody picks a model

    Scenario: The account's own, when the settings of Claude Code name none
      When the settings of Claude Code name no model
      Then the default is "claude-opus-5-6"

    Scenario Outline: The one that its settings name, <how>
      When the settings of Claude Code name the model "<named>"
      Then the default is "<default>"

      Examples:
        | how                                   | named         | default          |
        | by its exact id                       | haiku         | claude-haiku-5-5 |
        | as they name it when it is not listed | claude-next-9 | claude-next-9    |

    Scenario: It is not known when Claude Code offers nothing and its settings name none
      Given Claude Code offers no model
      When the settings of Claude Code name no model
      Then the default is not known
