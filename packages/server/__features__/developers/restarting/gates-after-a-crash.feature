Feature: Work at a gate is still there after T-Flow ended, whichever way

  Scenario Outline: The gate is open as it was, after <what>
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: rate-limit the events API per API key", with this summary:
      """
      ## Goal

      Hold `POST /v1/events` to 600 requests a minute per API key.
      """
    When T-Flow <ends and starts>
    Then the work waits for the human at the gate "Approve the plan" of the stage "Plan"
    And the work does not say that it was taken up again
    And the handoff to judge is "Plan: rate-limit the events API per API key"
    And its summary is still:
      """
      ## Goal

      Hold `POST /v1/events` to 600 requests a minute per API key.
      """

    Examples:
      | what         | ends and starts             |
      | a crash      | is killed, and starts again |
      | a clean stop | restarts                    |

  Scenario: The human approves it, and the agent goes on with the next step
    Given work that waits at the gate "Approve the plan"
    And T-Flow was killed, and started again
    When the human approves
    Then the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
    And its agent is working
    And its agent goes on
