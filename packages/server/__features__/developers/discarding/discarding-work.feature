Feature: The human discards work, which is then gone for good

  Its agent stops, and its worktree is deleted. Only what the agent had committed is kept, on its branch.

  Scenario: It is off the board, and the rest stays
    Given an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    When the human discards the work "CSV export for the delivery log"
    Then the board has this work, in this order:
      | Rate-limit the events API |
    And the work "CSV export for the delivery log" cannot be found any more: status 404, code "not_found"

  Scenario: Its agent is gone
    Given work whose agent is on the step "Implement"
    When the human discards the work
    Then its agent is gone
    And 0 agents run

  Scenario: Its worktree is deleted, and so is its branch when nothing was committed on it
    Given work whose agent is on the step "Implement"
    When the human discards the work
    Then there is no work, no branch and no worktree

  Scenario: A branch that has commits is kept, so that nothing which was committed is lost
    Given work whose agent is on the step "Implement"
    And its agent committed "Add the tests" on the branch of the work
    When the human discards the work
    Then there is no work on the board, and no worktree
    And git still has the branch of the work, with the commit "Add the tests" at its end

  Scenario: It can be discarded at a gate, while its agent asks, and when it is done
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And an agent at work on "CSV export for the delivery log"
    And that agent asks "Fix it here?", to be answered with "Yes" or "No"
    And work "Bump Node to 22" that is done
    When the human discards this work:
      | Rate-limit the events API       |
      | CSV export for the delivery log |
      | Bump Node to 22                 |
    Then there is no work on the board, and no worktree

  Scenario: Work that does not exist cannot be discarded
    When the human discards work that does not exist
    Then the request is refused with status 404 and the code "not_found"
