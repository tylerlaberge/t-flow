Feature: A real agent runs with the model that was picked for its work

  Scenario: That model is not the one that the settings name
    Given the model of the settings is not "claude-sonnet-5-6"
    When the human adds "Write a greeting", with the model "claude-sonnet-5-6" picked for it
    Then the real agent says that it runs with "claude-sonnet-5-6"

  Scenario: The human picks from the models that Claude Code offers their account
    Given T-Flow runs real agents
    Then the human can pick the model "claude-haiku-5-5"
