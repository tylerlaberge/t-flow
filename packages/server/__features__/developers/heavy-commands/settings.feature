Feature: The settings say which commands are heavy, and how many run at once

  Scenario: They are printed with the other settings
    Given only 1 command that begins with "check all" may run at once
    When the human has the settings printed
    Then one of the settings is "agents.heavy.limit: 1"
    And one of the settings is "agents.heavy.commands: check all"

  Scenario: Two may run at once when the settings name commands and no limit
    Given the settings file says:
      """
      agents:
        heavy:
          commands: [check all, npm test]
      """
    When the human has the settings printed
    Then one of the settings is "agents.heavy.limit: 2"
    And one of the settings is "agents.heavy.commands: check all, npm test"

  Scenario Outline: They are refused with <what>, and the problem is named
    Given the settings file says:
      """
      agents:
        heavy: <heavy>
      """
    When the human has the settings printed
    Then that fails, and the problem is with "<setting>"

    Examples:
      | what                         | heavy                           | setting               |
      | a limit of none              | { limit: 0, commands: [check] } | agents.heavy.limit    |
      | a limit and no commands      | { limit: 2 }                    | agents.heavy.commands |
      | an empty command             | { commands: [''] }              | agents.heavy.commands |
      | a path in place of a program | { commands: [./check] }         | agents.heavy.commands |
