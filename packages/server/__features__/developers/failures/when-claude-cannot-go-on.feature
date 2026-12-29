Feature: Work that failed since Claude cannot go on says what a person can do about it

  Claude Code ends the turn of an agent with an error of its own when it cannot reach the model. It names
  the error, and may print a few words. T-Flow says what to do, with those words after it.

  Background:
    Given a Claude agent at work, under the setting "permissions: auto"

  Scenario: Claude is not signed in
    When its turn ends with the error "authentication_failed", for which Claude Code prints "Invalid API key · Please run /login"
    Then T-Flow is told that the Claude agent failed with this, and nothing else of its turns:
      """
      Claude is not signed in. Sign in to Claude Code, or set ANTHROPIC_API_KEY, then retry. (Invalid API key · Please run /login)
      """

  Scenario: The account cannot use the model: each place is named where somebody may have asked for it
    When its turn ends with the error "model_not_found", for which Claude Code prints ""
    Then T-Flow is told that the Claude agent failed with this, and nothing else of its turns:
      """
      This account cannot use the model. It was picked for this work, or it is named in the flow in ~/.t-flow/flows.yaml or in agents.model of ~/.t-flow/settings.yaml.
      """

  Scenario: What Claude Code prints of the error is not shown as something that the agent said
    When its turn ends with the error "authentication_failed", for which Claude Code prints "Invalid API key · Please run /login"
    Then the session shows nothing that the agent said
