Feature: The answer to the question of trust counts once T-Flow has it

  The app does not take it for granted that the repository is trusted: T-Flow says so, or the question stays.
  Here the app runs by itself, in no browser and with no T-Flow behind it but what the scenario says.

  Background:
    Given an app that asks whether the human trusts the repository, and can be answered

  Scenario: No key does anything meanwhile
    When each of the keys "a", "?", "n", "g" and "Escape" is pressed there
    Then the app has taken none of them
    And neither the Add work form nor the sheet of keys is open there
    And the app there still asks

  Scenario: The answer goes to T-Flow, and until that has said so the repository is not taken for trusted
    When the human answers there that they trust the repository
    Then the app has sent just that to T-Flow
    And the app there still asks

  Scenario: The question goes when T-Flow says that the repository is trusted
    Given the human answered there that they trust the repository
    When T-Flow says there that the repository is trusted
    Then the app there asks no more

  Scenario: An answer that T-Flow refuses leaves the question, with why
    Given T-Flow will refuse the answer there, and say "T-Flow failed to do this."
    When the human answers there that they trust the repository
    Then the app there still asks, and says "T-Flow failed to do this."
    And the question can be answered there

  Scenario: There is no answer while no T-Flow is there to hear it
    Given the app there has lost its link to T-Flow
    When the human answers there that they trust the repository
    Then the app has sent nothing to T-Flow
    And the app there still asks
    And the question cannot be answered there
