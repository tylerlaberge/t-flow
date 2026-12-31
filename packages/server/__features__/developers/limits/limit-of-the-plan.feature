Feature: A limit of the Claude plan holds agents up until it resets

  Claude refuses every agent while a limit of the human's plan is reached. That is no failure: the agents
  wait, and no other is started only to be refused too.

  Scenario: An agent that was refused carries on with its step once the limit has reset
    Given work whose agent is on the step "Implement"
    And its agent was told 3 things in all
    When that agent reaches the 5-hour limit, which resets in 2 seconds
    Then once the limit has reset, its agent was told 4 things in all
    And the last thing its agent was told contains each of these:
      | You were stopped because a Claude limit of the human’s plan was reached. |
      | Carry on with "Implement"                                                |
    And its agent is working
    And the work does not say that it waits for a limit
    And its agent goes on

  Rule: The limit is taken to hold until an agent that was refused does something again

    Scenario: While it holds, new work waits for it, though there is a place
      Given an agent at work on "Rate-limit the events API"
      And that agent reached the 5-hour limit, which resets in 3 hours
      When the human adds work described as "Endpoint settings: validate the URL"
      Then the work is now queued
      And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."

    Scenario: An agent that was not refused may go on talking: that does not mean that the limit has reset
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"
      And the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
      And the agent of "CSV export for the delivery log" said "The export is in place."
      When the human adds work described as "Endpoint settings: validate the URL"
      Then the work is now queued
      And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."

    Scenario: Nor does it when an agent that was not refused answers the human at a gate meanwhile
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"
      And the agent of "Rate-limit the events API" reached the 5-hour limit, which resets in 3 hours
      And the agent of "CSV export for the delivery log" handed over "Plan written"
      And the human wrote "Why CSV?" to the agent of "CSV export for the delivery log"
      And the agent of "CSV export for the delivery log" said "Every spreadsheet opens it."
      When the human adds work described as "Endpoint settings: validate the URL"
      Then the work is now queued
      And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."

    Scenario: Once an agent that was refused does something, new work starts again
      Given an agent at work on "Rate-limit the events API"
      And that agent reached the 5-hour limit, which resets in 3 hours
      And the human wrote "Try again." to the agent, which read it
      And that agent is running the command "cat src/limiter.ts"
      When the human adds work described as "Endpoint settings: validate the URL"
      Then the work is now working
      And the work "Rate-limit the events API" does not say that it waits for a limit

    Scenario: An agent that got through goes on talking while another is refused: that limit holds too
      Given an agent at work on "Rate-limit the events API"
      And that agent reached the 5-hour limit, which resets in 3 hours
      And the human wrote "Try again." to the agent, which read it
      And its agent said "Going on with the plan."
      And an agent at work on "CSV export for the delivery log"
      And that agent reached the weekly limit, which resets in 3 hours
      And the agent of "Rate-limit the events API" said "The plan is ready."
      When the human adds work described as "Endpoint settings: validate the URL"
      Then the work is now queued
      And the work says that this is happening now: "Starts when your weekly Claude limit resets."

  Rule: At a gate the limit changes nothing but that a message goes unanswered

    Scenario: The gate stays open, and the session says that the message was not answered
      Given work that waits at the gate "Approve the plan"
      And the human wrote "Why Redis?" to the agent, which read it
      When that agent reaches the 5-hour limit, which resets in 3 hours
      Then the work still waits at the gate "Approve the plan", in cycle 1
      And the last marks in the session are:
        | mark   | note                                                                                                       |
        | failed | Claude’s usage limit is reached, so your message was not answered. Send it again once the limit has reset. |

    Scenario: It holds up new work all the same
      Given work that waits at the gate "Approve the plan"
      And the human wrote "Why Redis?" to the agent, which read it
      And that agent reached the 5-hour limit, which resets in 3 hours
      When the human adds work described as "Endpoint settings: validate the URL"
      Then the work is now queued
      And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."
