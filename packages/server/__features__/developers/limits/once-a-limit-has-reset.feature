Feature: Once a limit of the plan has reset, everything goes on by itself

  Two agents may work at once here.

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"

  Scenario: The agents that waited go on, and queued work still waits for a place
    Given an agent at work on "CSV export for the delivery log"
    And work "Endpoint settings: validate the URL" that waits in the queue
    When the agents of "Rate-limit the events API" and "CSV export for the delivery log" reach the 5-hour limit, which resets in 2 seconds
    Then once the limit has reset, the agent of "Rate-limit the events API" is told to carry on
    And once the limit has reset, the agent of "CSV export for the delivery log" is told to carry on
    And the work "Rate-limit the events API" does not say that it waits for a limit
    And the work "CSV export for the delivery log" does not say that it waits for a limit
    And the work "Endpoint settings: validate the URL" is now queued
    And the work says that this is happening now: "Starts when an agent is free. 2 of 2 are running."

  Scenario: Queued work starts where a place is free, and its agent is told its step
    Given the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 2 seconds
    When the human adds work described as "CSV export for the delivery log"
    Then the work is now queued
    And once the limit has reset, the work "CSV export for the delivery log" starts, and its agent is told "Your step now: Plan · Write the plan"

  Rule: T-Flow may be stopped and started again meanwhile

    Scenario: Before the reset everything waits as it did, and no agent is told anything
      Given the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
      And work "CSV export for the delivery log" that waits in the queue
      When T-Flow is killed, and starts again
      Then all work stands like this:
        | work                            | state   | what it says                                 |
        | Rate-limit the events API       | working | Waits for your 5-hour Claude limit to reset. |
        | CSV export for the delivery log | queued  | Starts when your 5-hour Claude limit resets. |
      And the agent of "Rate-limit the events API" was told 1 thing in all
      And the agent of "CSV export for the delivery log" was told nothing yet

    Scenario: After the reset everything goes on by itself
      Given the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 2 seconds
      And work "CSV export for the delivery log" that waits in the queue
      And T-Flow was stopped, and that limit has reset since
      When T-Flow starts again
      Then once the limit has reset, the work "CSV export for the delivery log" starts, and its agent is told "Your step now: Plan · Write the plan"
      And the work "Rate-limit the events API" is now working
      And the work "Rate-limit the events API" does not say that it waits for a limit
      And the work "Rate-limit the events API" needs nothing of the human
