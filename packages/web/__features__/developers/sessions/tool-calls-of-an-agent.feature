Feature: Each tool call of an agent is one line, which opens to all of it

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: The line says the tool, what it was called with, and how it ended
    Given its agent made the tool call "Bash pnpm vitest run src/dlq --reporter=dot", which failed like this:
      | result | exit 1 · 2 failed, 9 passed                 |
      | output | FAIL  src/dlq/dlq.repository.test.ts > list |
    When the human opens the page of the work
    Then the line of the tool call "Bash pnpm vitest run src/dlq --reporter=dot" ends with "exit 1 · 2 failed, 9 passed"
    And the session does not show "FAIL  src/dlq/dlq.repository.test.ts > list"

  Scenario: It opens to what the call printed
    Given its agent made the tool call "Bash pnpm vitest run src/dlq", which ended like this:
      | result | exit 1 · 2 failed, 9 passed                 |
      | output | FAIL  src/dlq/dlq.repository.test.ts > list |
    And the human is on the page of the work
    When the human opens the tool call "Bash pnpm vitest run src/dlq"
    Then the session shows "FAIL  src/dlq/dlq.repository.test.ts > list"

  Scenario: It shuts again
    Given its agent made the tool call "Bash pnpm vitest run src/dlq", which ended like this:
      | output | FAIL  src/dlq/dlq.repository.test.ts > list |
    And the human is on the page of the work
    And the human opened the tool call "Bash pnpm vitest run src/dlq"
    When the human shuts the tool call "Bash pnpm vitest run src/dlq"
    Then the session does not show "FAIL  src/dlq/dlq.repository.test.ts > list"

  Scenario: While the call runs the line says so, and then how it ended
    Given its agent started the tool call "Bash pnpm vitest run src/dlq"
    And the human is on the page of the work
    And the line of the tool call "Bash pnpm vitest run src/dlq" ends with "running"
    When that tool call ends with the result "exit 0 · 11 passed"
    Then the line of the tool call "Bash pnpm vitest run src/dlq" ends with "exit 0 · 11 passed"

  Scenario: An edit opens to what it changed, with the lines put in and taken out told apart
    Given its agent made the tool call "Edit src/dlq/dlq.repository.ts", with the result "+2 −1" and this diff:
      """
      @@ -54,3 +54,4 @@ export class DlqRepository {
         async list(filter: DlqFilter = {}) {
      -    return this.db.query(LIST_BY_ENDPOINT);
      +    if (!filter.endpointId) return this.db.query(LIST_ALL);
      +    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId]);
         }
      """
    And the human is on the page of the work
    When the human opens the tool call "Edit src/dlq/dlq.repository.ts"
    Then the changes to "src/dlq/dlq.repository.ts" are shown as these lines:
      | line                                                         | read out as                                                                  |
      | @@ -54,3 +54,4 @@ export class DlqRepository {               |                                                                              |
      | async list(filter: DlqFilter = {}) {                         | Line 54: async list(filter: DlqFilter = {}) {                                |
      | return this.db.query(LIST_BY_ENDPOINT);                      | Removed, line 55: return this.db.query(LIST_BY_ENDPOINT);                    |
      | if (!filter.endpointId) return this.db.query(LIST_ALL);      | Added, line 55: if (!filter.endpointId) return this.db.query(LIST_ALL);      |
      | return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId]); | Added, line 56: return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId]); |
      | }                                                            | Line 57: }                                                                   |

  Scenario: What a subagent calls is folded away inside of the call that started the subagent
    Given its agent started the tool call "Agent code-reviewer · Review the diff"
    And the call "Read src/export/csv-stream.ts" was made inside of "Agent code-reviewer · Review the diff"
    And the tool call "Agent code-reviewer · Review the diff" ended with the result "3 findings"
    And the human is on the page of the work
    And the call "Read src/export/csv-stream.ts" is folded away inside of "Agent code-reviewer · Review the diff"
    When the human opens the tool call "Agent code-reviewer · Review the diff"
    Then inside of the tool call "Agent code-reviewer · Review the diff" the human sees the call "Read src/export/csv-stream.ts"

  Scenario: A long run of calls is one line, which opens to them
    Given its agent made these tool calls:
      | Read src/events/a.ts |
      | Read src/events/b.ts |
      | Read src/events/c.ts |
      | Read src/events/d.ts |
      | Read src/events/e.ts |
      | Read src/events/f.ts |
    And its agent said "There is no limiter anywhere in the API today."
    And the human is on the page of the work
    And the session has folded the calls into the line "6 tool calls: 6 Read"
    When the human opens that line
    Then the session shows each of these tool calls:
      | Read src/events/a.ts |
      | Read src/events/b.ts |
      | Read src/events/c.ts |
      | Read src/events/d.ts |
      | Read src/events/e.ts |
      | Read src/events/f.ts |

  Scenario: "Fold all" shuts every call that is open
    Given its agent made the tool call "Bash pnpm lint", which ended like this:
      | output | Checked 212 files. |
    And its agent made the tool call "Bash pnpm typecheck", which ended like this:
      | output | Found 0 errors. |
    And the human is on the page of the work
    And the human opened the tool call "Bash pnpm lint"
    And the human opened the tool call "Bash pnpm typecheck"
    When the human presses "Fold all" in the session
    Then the session does not show "Checked 212 files."
    And the session does not show "Found 0 errors."

  Scenario: A thought is a line that says how long it took, and opens to the thought
    Given its agent thought for 12 seconds: "If the worker dedupes on the key, a replay must reuse it."
    And the human is on the page of the work
    And the session has a line for a thought that took 12 seconds
    And the session does not show "a replay must reuse it"
    When the human opens the thought that took 12 seconds
    Then the session shows "If the worker dedupes on the key, a replay must reuse it."
