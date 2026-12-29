Feature: The human starts queued work now, over the limit

  The place that such work gets is beyond the limit. It is that work's alone, and costs no other its own.

  Background:
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits in the queue

  Scenario: The work starts, and the other goes on
    When the human starts the work now
    Then the work is now working
    And the work "Rate-limit the events API" is now working
    And 2 agents run

  Scenario: Its agent goes on at once with an answer, in the place that it has
    Given the human started the work now
    And that agent asks "Per key or per project?", to be answered with "Per key" or "Per project"
    When the human answers with the option "Per key"
    Then the work is now working
    And 2 agents run

  Scenario: So does the agent that was there before
    Given the human started the work now
    When the agent of "Rate-limit the events API" asks a question, and the human answers it
    Then the work "Rate-limit the events API" is now working
    And 2 agents run

  Scenario: The place is gone once the human pauses the work, which then queues like any other
    Given the human started the work now
    And that agent is paused
    When the human resumes the work
    Then the work is now queued
    And 1 agent runs
