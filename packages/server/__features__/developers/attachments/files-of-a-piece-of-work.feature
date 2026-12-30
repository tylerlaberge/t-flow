Feature: A piece of work lists the files it has

  Scenario: Those of the human and of the agent are in one list, the oldest first
    Given work "Dead-letter queue: filter by endpoint" that was added with the file "degraded-badge-sketch.png"
    And the work came to the step "Implement"
    And its agent wrote "all green" into the file "vitest.log" of its worktree
    And its agent attached the file "vitest.log"
    When the human attaches the file "failure-streak-query.sql"
    Then the files of the work are:
      | name                      | added by  | stage   |
      | degraded-badge-sketch.png | the human |         |
      | vitest.log                | the agent | Develop |
      | failure-streak-query.sql  | the human | Develop |

  Scenario: Each says in which cycle it was added
    Given work that waits at the gate "Approve the plan"
    And the human attached the file "degraded-badge-sketch.png"
    And the human asked for changes with the note "Use a token bucket."
    When the human attaches the file "failure-streak-query.sql"
    Then the files of the work are:
      | name                      | cycle |
      | degraded-badge-sketch.png | 1     |
      | failure-streak-query.sql  | 2     |

  Scenario: Work that was given none has none
    Given work whose agent is on the step "Write the plan"
    Then the work has no files
