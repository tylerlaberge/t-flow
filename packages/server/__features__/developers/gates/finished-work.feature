Feature: Work that is finished gives up its agent and its worktree, and keeps its branch

  Work is finished once the last step of its flow is done.

  Scenario: Its worktree is gone, and its branch is not
    Given work whose agent is on the step "Write the plan"
    When each step of the work is handed over or approved, to the end
    Then the work is done, in cycle 1
    And the work has no worktree any more, and git knows of none
    And git still has the branch of the work

  Scenario: Its agent is gone
    Given work that waits at the gate "Merge"
    And the human approved
    When its agent tries to hand over "One more thing"
    Then the request is refused with status 409 and the code "not_working"
    And the refusal says "has no agent at work on it now"

  Scenario: It stays on the board, as done
    Given work "Rate-limit the events API per API key" that waits at the gate "Merge"
    When the human approves
    Then the board has this work, in this order:
      | Rate-limit the events API per API key |
    And the work is done, in cycle 1

  Scenario: Its session ends there
    Given work that waits at the gate "Merge"
    When the human approves
    Then the last marks in the session are:
      | mark     | note |
      | approved |      |
      | done     |      |
