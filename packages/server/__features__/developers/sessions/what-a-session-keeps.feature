Feature: The session of a piece of work keeps everything that its agent did and was told

  Each piece of work has one session: the transcript of all that passed between T-Flow, its agent and the
  human. It is kept line by line, so that the app can show it live, and show it again after a restart.

  Scenario: It opens with the adding of the work, its first step, and what the agent was told
    When the human adds work described as "Rate-limit the events API per API key"
    Then the session has these lines, and no other:
      | what                          | stage | step           |
      | the work was added            | Plan  | Write the plan |
      | the step began                | Plan  | Write the plan |
      | the agent was told what to do | Plan  | Write the plan |

  Scenario: Its lines are numbered in the order in which they were written
    Given work whose agent is on the step "Write the plan"
    When its agent says "Reading how a request reaches the events route."
    Then the session has these lines, and no other:
      | no. | what                          |
      | 1   | the work was added            |
      | 2   | the step began                |
      | 3   | the agent was told what to do |
      | 4   | the agent said                |

  Scenario: What the agent says is kept, in order
    Given work whose agent is on the step "Write the plan"
    And its agent said "Before I plan, I will read how a request reaches the events route."
    When its agent says "There is no limiter anywhere in the API today."
    Then the session has what the agent said, in this order:
      | Before I plan, I will read how a request reaches the events route. |
      | There is no limiter anywhere in the API today.                     |

  Scenario: What it thinks is kept, with how long that took
    Given work whose agent is on the step "Write the plan"
    When its agent thinks for 12 seconds: "If the worker dedupes on the key, a replay must reuse it."
    Then the session has one thought, which took 12 seconds: "If the worker dedupes on the key, a replay must reuse it."

  Scenario: Its todo list is kept each time that it writes it anew
    Given work whose agent is on the step "Write the plan"
    And its agent wrote this todo list:
      | item                 | state   |
      | Add the token bucket | current |
      | Apply the guard      | pending |
    When its agent writes this todo list:
      | item                 | state   |
      | Add the token bucket | done    |
      | Apply the guard      | current |
    Then the session has these todo lists:
      | done                 | current              | pending         |
      |                      | Add the token bucket | Apply the guard |
      | Add the token bucket | Apply the guard      |                 |

  Scenario: What it hands over stands where it handed it over, and leads to it
    Given work whose agent is on the step "Write the plan"
    And its agent said "The plan is written."
    When its agent hands over "Plan: rate-limit the events API per API key"
    Then the session ends with these lines:
      | what                  | words                                       |
      | the agent said        | The plan is written.                        |
      | the agent handed over | Plan: rate-limit the events API per API key |
    And that line leads to the handoff that waits to be judged

  Rule: A tool call is one line, which says what became of the call

    Scenario: It is running from its start
      Given work whose agent is on the step "Write the plan"
      When its agent starts the tool call "Bash pnpm vitest run src/dlq"
      Then the session has one line for that call, which says:
        | call  | Bash pnpm vitest run src/dlq |
        | state | running                      |

    Scenario: When it ends, the same line says how, and what the call printed
      Given work whose agent is on the step "Write the plan"
      And its agent started the tool call "Bash pnpm vitest run src/dlq"
      And the session has one line for that call, which says:
        | call  | Bash pnpm vitest run src/dlq |
        | state | running                      |
      When that tool call ends like this:
        | result | exit 0 · 11 passed                                   |
        | output | Test Files  3 passed (3)\n     Tests  11 passed (11) |
      Then the same line now says, and there is no other for that call:
        | call   | Bash pnpm vitest run src/dlq                         |
        | state  | done                                                 |
        | result | exit 0 · 11 passed                                   |
        | output | Test Files  3 passed (3)\n     Tests  11 passed (11) |

    Scenario: A call that fails says so
      Given work whose agent is on the step "Write the plan"
      And its agent started the tool call "Bash pnpm vitest run src/dlq"
      When that tool call fails with the result "exit 1 · 2 failed, 9 passed"
      Then the session has one line for that call, which says:
        | call   | Bash pnpm vitest run src/dlq |
        | state  | failed                       |
        | result | exit 1 · 2 failed, 9 passed  |

    Scenario: An edit carries its diff
      Given work whose agent is on the step "Write the plan"
      When its agent makes the tool call "Edit src/dlq/dlq.repository.ts", with the result "+2 −1" and this diff:
        """
        @@ -54,3 +54,4 @@ export class DlqRepository {
           async list(filter: DlqFilter = {}) {
        -    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);
        +    if (!filter.endpointId) return this.db.query(LIST_ALL, []);
        +    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);
           }
        """
      Then the session has these tool calls:
        | call                           | made inside of |
        | Edit src/dlq/dlq.repository.ts |                |
      And the session has one line for that call, with the result "+2 −1" and this diff:
        """
        @@ -54,3 +54,4 @@ export class DlqRepository {
           async list(filter: DlqFilter = {}) {
        -    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);
        +    if (!filter.endpointId) return this.db.query(LIST_ALL, []);
        +    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);
           }
        """

    Scenario: A call that a subagent makes leads to the call that started the subagent
      Given work whose agent is on the step "Write the plan"
      And its agent started the tool call "Agent code-reviewer · Review the diff"
      And the call "Read src/export/csv-stream.ts" was made inside of "Agent code-reviewer · Review the diff"
      When the tool call "Agent code-reviewer · Review the diff" ends with the result "3 findings"
      Then the session has these tool calls:
        | call                                  | made inside of                        |
        | Agent code-reviewer · Review the diff |                                       |
        | Read src/export/csv-stream.ts         | Agent code-reviewer · Review the diff |

    Scenario: A call of a subagent in the background is not over with the turn of its agent, and says how it ended
      Given work whose agent is on the step "Write the plan"
      And its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm vitest run"
      And its agent ended its turn without handing over
      When the tool call "Bash pnpm vitest run" ends with the result "exit 0 · 47 passed"
      Then the tool calls of the session stand like this:
        | call                                  | state | result             |
        | Agent code-reviewer · Review the diff | done  |                    |
        | Bash pnpm vitest run                  | done  | exit 0 · 47 passed |

    Scenario: A call that can get no result any more is cut off, and one that has ended stays as it was
      Given work whose agent is on the step "Write the plan"
      And its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm lint"
      And the tool call "Bash pnpm lint" ended with the result "exit 0"
      And that subagent started the tool call "Bash pnpm vitest run"
      When Claude Code says that nothing will come of the tool call "Bash pnpm vitest run" any more
      Then the tool calls of the session stand like this:
        | call                                  | state       |
        | Agent code-reviewer · Review the diff | done        |
        | Bash pnpm lint                        | done        |
        | Bash pnpm vitest run                  | interrupted |

    Scenario: When the work is done its agent is let go, and a call that still ran is cut off with it
      Given work that waits at the gate "Merge"
      And the human wrote "Is the changelog right?" to the agent, which read it
      And its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm vitest run"
      When the human approves
      Then the work is done, in cycle 1
      And the tool calls of the session stand like this:
        | call                                  | state       |
        | Agent code-reviewer · Review the diff | done        |
        | Bash pnpm vitest run                  | interrupted |
