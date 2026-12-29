Feature: The human stops work and discards it, and is asked first

  Background:
    Given an agent at work on "Rate-limit the events API"
    And the work came to the step "Implement"
    And the human is on the page of the work

  Scenario: "Stop and discard" is under "More", and says what will go
    When the human picks "Stop and discard" under "More"
    Then the human is asked "Stop and discard this work?"
    And the question says each of these:
      | Rate-limit the events API                     |
      | tf/rate-limit-the-events-api                  |
      | Uncommitted changes in its worktree are lost. |

  Scenario: Until the human says yes, the agent works on
    When the human picks "Stop and discard" under "More"
    Then the human is asked "Stop and discard this work?"
    And the work is on the step "Implement", in cycle 1, with its agent working

  Scenario: Yes discards the work, and leads back to the board
    Given the human picked "Stop and discard" under "More"
    When the human answers that question with "Stop and discard"
    Then the board is open, and says "The line is clear."
    And there is no work on the board

  Scenario: "Keep it" leaves the work as it was
    Given the human picked "Stop and discard" under "More"
    When the human answers that question with "Keep it"
    Then the question is gone
    And the work is on the step "Implement", in cycle 1, with its agent working
