Feature: At a gate no agent is at work, so there is nothing to hold back or to set going

  Scenario Outline: The human <does what>: that is refused, and the gate stays open
    Given work that waits at the gate "Approve the plan"
    When the human <does what>
    Then the request is refused with status 409 and the code "<code>"
    And the work still waits at the gate "Approve the plan", in cycle 1
    And its agent was told 1 thing in all

    Examples:
      | does what            | code        |
      | pauses the work      | not_running |
      | resumes the work     | not_paused  |
      | interrupts the agent | not_running |
      | retries the work     | not_failed  |
      | starts the work now  | not_queued  |
