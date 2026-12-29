Feature: Work says how full the context of its agent is

  What an agent has before it at once is its context. It fills up in that agent alone.

  Scenario: The work says what the agent said last, and how many tokens fit
    Given an agent at work on "Rate-limit the events API"
    And its agent said that its context holds 230000 of 1000000 tokens
    When its agent says that its context holds 60000 of 1000000 tokens
    Then the work says that the context of its agent holds 60000 of 1000000 tokens

  Scenario: What one agent says is nothing to the work of another
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    When the agent of "Rate-limit the events API" says that its context holds 230000 of 1000000 tokens
    Then the work "Rate-limit the events API" says that the context of its agent holds 230000 of 1000000 tokens
    And the work "CSV export for the delivery log" says nothing of the context of its agent

  Scenario: It is still known at a gate, and after a restart
    Given an agent at work on "Rate-limit the events API"
    And its agent said that its context holds 230000 of 1000000 tokens
    And its agent handed over "Plan written"
    When T-Flow restarts
    Then the work still waits at the gate "Approve the plan", in cycle 1
    And the work says that the context of its agent holds 230000 of 1000000 tokens
