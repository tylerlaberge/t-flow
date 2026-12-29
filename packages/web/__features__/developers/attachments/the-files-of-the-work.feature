Feature: The tab "Attachments" lists the files of a piece of work

  Scenario: Work with none says what will appear there, and offers to add one
    Given work whose agent is on the step "Implement"
    When the human opens the tab "Attachments" of the work
    Then the open tab says "No attachments yet. Files you add, and recordings the agent makes as proof, appear here."
    And the open tab has the button "Add a file"
    And the tab "Attachments" reads "Attachments"

  Scenario: Each file says who added it, and at which stage, the oldest first
    Given work "Dead-letter queue: filter by endpoint" that was added with the file "degraded-badge-sketch.png"
    And the work came to the step "Implement"
    And its agent made the recording "recordings/dlq-replay-selected.webm" in its worktree
    And its agent attached the file "recordings/dlq-replay-selected.webm"
    When the human opens the tab "Attachments" of the work
    Then these files are listed, and no other:
      | name                      | added by | when                 |
      | degraded-badge-sketch.png | You      | when adding the work |
      | dlq-replay-selected.webm  | Agent    | Develop · cycle 1    |

  Scenario: The tab counts them
    Given work whose agent is on the step "Implement"
    And the human attached the file "degraded-badge-sketch.png"
    And the human attached the file "vitest-dlq.log"
    When the human opens the page of the work
    Then the tab "Attachments" reads "Attachments 2"

  Scenario: One that the agent attaches appears there, with no need to load the page again
    Given work whose agent is on the step "Implement"
    And its agent wrote "all green" into the file "vitest.log" of its worktree
    And the human opened the tab "Attachments" of the work
    And the open tab says "No attachments yet."
    When its agent attaches the file "vitest.log", with the caption "The replay tests, all passing."
    Then these files are listed, and no other:
      | name       | added by | when              |
      | vitest.log | Agent    | Develop · cycle 1 |
    And the tab "Attachments" reads "Attachments 1"

  Scenario: The list can be narrowed to the files of the agent, or to those of the human
    Given work whose agent is on the step "Implement"
    And the human attached the file "degraded-badge-sketch.png"
    And its agent wrote "all green" into the file "vitest.log" of its worktree
    And its agent attached the file "vitest.log"
    And its agent wrote "# Findings" into the file "findings.md" of its worktree
    And its agent attached the file "findings.md"
    And the human opened the tab "Attachments" of the work
    And over the list are these choices:
      | All 3            |
      | From the agent 2 |
      | From you 1       |
    When the human picks the choice "From the agent"
    Then the choice "From the agent" is the one that is picked
    And these files are listed, and no other:
      | name        | added by | when              |
      | vitest.log  | Agent    | Develop · cycle 1 |
      | findings.md | Agent    | Develop · cycle 1 |

  Scenario: A file that the human adds there is theirs, at the stage that the work is in
    Given work whose agent is on the step "Implement"
    And the human opened the tab "Attachments" of the work
    When the human adds the file "failure-streak-query.sql" there
    Then these files are listed, and no other:
      | name                     | added by | when              |
      | failure-streak-query.sql | You      | Develop · cycle 1 |
    And T-Flow has these files of the work, and no other:
      | name                     | added by  |
      | failure-streak-query.sql | the human |
