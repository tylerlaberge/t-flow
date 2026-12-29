Feature: Under the handoff it says where each choice leads

  Scenario: To the next step, or back to a stage as the next cycle
    Given work that waits at the gate "Approve the plan"
    When the human opens the page of the work
    Then under the handoff it says "Approve starts TDD · Write the tests first."
    And under the handoff it says "Request changes returns to Plan, as cycle 2."

  Scenario: Where the next step is the human's too, it says that it is theirs
    Given work that waits at the gate "Approve the code"
    When the human opens the page of the work
    Then under the handoff it says "Approve moves on to Merge, which is yours."

  Scenario: Where the gate names a stage of its own to go back to, it says that one
    Given work on the flow "Hardened change" that waits at the gate "Approve the security review"
    When the human opens the page of the work
    Then under the handoff it says "Request changes returns to Implement, as cycle 2."

  Scenario: At the last step of the flow, approving finishes the work
    Given work on the flow "Hardened change" that waits at the gate "Sign off and merge"
    When the human opens the page of the work
    Then under the handoff it says "Approve finishes the work."

  Scenario: The choice stays in view while a long handoff scrolls
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan", with a summary of 200 paragraphs, the last of them "The last line of the plan."
    And the human is on the page of the work
    When the human scrolls to the end of the summary
    Then the buttons "Approve" and "Request changes" are still in view
