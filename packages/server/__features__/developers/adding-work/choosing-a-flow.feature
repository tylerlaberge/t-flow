Feature: New work follows one of the human's flows, and keeps it

  Scenario: Work follows the flow that it is added with
    When the human adds work described as "Bump Node to 22 and fix the Docker build", on the flow "Quick fix"
    Then the work follows the flow "Quick fix"
    And the work is on the step "Make the fix" of the stage "Fix", in cycle 1

  Scenario: Work keeps the flow that it started with when the flows file changes
    Given work described as "Rate-limit the events API per API key"
    And the human renamed the stage "Plan" to "Shape" in the flows file, and T-Flow has read that
    When the human adds work described as "CSV export for the delivery log"
    Then the work "CSV export for the delivery log" is on the stage "Shape"
    And the work "Rate-limit the events API per API key" is on the stage "Plan"
