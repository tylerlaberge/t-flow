Feature: What can be the name of a model

  T-Flow passes the name on to Claude Code as it is written, so it need not know the model. It refuses only
  what can be the name of none.

  Scenario Outline: <kind> names a model
    When "<written>" is written for a model
    Then it names the model "<written>"

    Examples:
      | kind                          | written                           |
      | A short name                  | opus                              |
      | One with a longer context     | opus[1m]                          |
      | An exact id                   | claude-opus-5-6                   |
      | One of a cloud provider's own | us.anthropic.claude-opus-5-6-v1:0 |

  Scenario: Spaces around a name are no part of it
    When " haiku " is written for a model
    Then it names the model "haiku"

  Scenario Outline: <what> names none
    When "<written>" is written for a model
    Then it names no model

    Examples:
      | what                                    | written                        |
      | Nothing at all                          |                                |
      | Several words                           | the fast one                   |
      | What begins like an option of a command | --dangerously-skip-permissions |
