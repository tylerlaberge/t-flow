Feature: While a limit of the plan is reached, no other agent starts

  Claude would only refuse it too. Two agents may work at once here.

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"

  Scenario: The agents that wait for the reset keep their places, and the queue stands still
    Given an agent at work on "CSV export for the delivery log"
    And work "Endpoint settings: validate the URL" that waits in the queue
    When the agents of "Rate-limit the events API" and "CSV export for the delivery log" reach the 5-hour limit, which resets in 3 hours
    Then all work stands like this:
      | work                                | state   | place in the queue | what it says                                 |
      | Rate-limit the events API           | working |                    | Waits for your 5-hour Claude limit to reset. |
      | CSV export for the delivery log     | working |                    | Waits for your 5-hour Claude limit to reset. |
      | Endpoint settings: validate the URL | queued  | 1                  | Starts when your 5-hour Claude limit resets. |
    And 2 of 2 agents run, and 1 piece of work waits in the queue
    And the agent of "Endpoint settings: validate the URL" was told nothing yet

  Scenario: New work queues, though there is a place
    Given the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
    When the human adds work described as "CSV export for the delivery log"
    Then the work is now queued
    And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."
    And 1 of 2 agents run, and 1 piece of work waits in the queue

  Scenario: Approved work queues too, on its next step
    Given work "Encrypt the signing secrets" that waits at the gate "Approve the plan"
    And the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
    When the human approves
    Then the work is now queued
    And the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
    And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."

  Scenario: A place that comes free is not given away
    Given an agent at work on "CSV export for the delivery log"
    And work "Endpoint settings: validate the URL" that waits in the queue
    And the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
    When the agent of "CSV export for the delivery log" hands over "Plan written"
    Then all work stands like this:
      | work                                | state   |
      | Rate-limit the events API           | working |
      | CSV export for the delivery log     | waiting |
      | Endpoint settings: validate the URL | queued  |
    And 1 of 2 agents run, and 1 piece of work waits in the queue
