Feature: The human need not wait for a limit to reset, having bought more

  Here "Rate-limit the events API" waits for the reset, and "CSV export for the delivery log" has not started
  since. There is a place for both.

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"
    And the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
    And work "CSV export for the delivery log" that waits in the queue

  Scenario: An agent that they write to tries again at once
    When the human writes "I bought more usage. Go on." to the agent of "Rate-limit the events API"
    Then the agent of "Rate-limit the events API" has read the message "I bought more usage. Go on."
    And the work "Rate-limit the events API" is now working
    And the work "Rate-limit the events API" does not say that it waits for a limit

  Scenario: When that agent gets through, the queued work starts too
    Given the human wrote "I bought more usage. Go on." to the agent of "Rate-limit the events API"
    When the agent of "Rate-limit the events API" says "Going on with the plan."
    Then the work "CSV export for the delivery log" is now working

  Scenario: When Claude refuses it again, it waits again, and nothing else starts
    Given the human wrote "Try again." to the agent of "Rate-limit the events API"
    When the agent of "Rate-limit the events API" reaches the 5-hour limit, which resets in 3 hours
    Then all work stands like this:
      | work                            | state   | what it says                                 |
      | Rate-limit the events API       | working | Waits for your 5-hour Claude limit to reset. |
      | CSV export for the delivery log | queued  | Starts when your 5-hour Claude limit resets. |

  Scenario: Queued work that they start now starts, limit or not
    When the human starts the work now
    Then its agent is working
