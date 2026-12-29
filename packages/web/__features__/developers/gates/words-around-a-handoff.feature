Feature: The Handoff tab says which handoff it shows, and what a decision does

  Scenario: The last handoff is headed with the stage and the step that it came from
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan: rate-limit the events API per API key"
    And the human approved with the note "Good."
    When the human opens the tab "Handoff" of the work
    Then the last handoff is headed "Last handoff · Plan · Write the plan"

  Scenario: Beside the button of the last step it says that the work is finished by it
    Given work that waits at the gate "Merge"
    When the human opens the page of the work
    Then beside the button "Mark as done" it says "Mark as done finishes the work."
