Feature: Work for which there is no place waits in a queue

  Only so many agents work at once. Work that is added beyond that waits, and starts once a place comes
  free.

  Background:
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"

  Scenario: Its agent is told nothing until it starts
    When the human adds work described as "CSV export for the delivery log"
    Then the work is now queued
    And its agent was told nothing yet
    And 1 agent runs

  Scenario: It starts once a place comes free, and its agent is told its first step
    Given work "CSV export for the delivery log" that waits in the queue
    When the human pauses the work "Rate-limit the events API"
    Then the work is now working
    And 1 agent runs
    And its agent was told 1 thing in all
    And the last thing its agent was told contains each of these:
      | CSV export for the delivery log      |
      | Your step now: Plan · Write the plan |
