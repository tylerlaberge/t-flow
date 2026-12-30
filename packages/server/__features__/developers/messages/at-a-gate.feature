Feature: The human can ask the agent something before they decide at a gate

  A message at a gate is a question to the agent, and no decision.

  Background:
    Given work that waits at the gate "Approve the plan"

  Scenario: The agent reads it at once, and the gate stays open
    When the human writes "Why Redis and not an in-memory bucket?" to the agent
    Then that message was read at once
    And its agent has read these messages of the human:
      | Why Redis and not an in-memory bucket? |
    And the work still waits at the gate "Approve the plan", in cycle 1

  Scenario: The agent answers, and the human still has the same handoff to judge
    Given the handoff to judge is "Write the plan: handed over"
    And the human wrote "Why Redis and not an in-memory bucket?" to the agent, which read it
    And its agent said "Two API servers would each keep a bucket of their own."
    When its agent ends its turn without handing over
    Then the work still waits at the gate "Approve the plan", in cycle 1
    And no question is open
    And the handoff to judge is "Write the plan: handed over"

  Scenario: The human can approve after such an exchange
    Given the human wrote "Why Redis and not an in-memory bucket?" to the agent, which read it
    And its agent said "Two API servers would each keep a bucket of their own."
    And its agent ended its turn without handing over
    When the human approves
    Then the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
    And its agent is working
