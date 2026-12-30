Feature: The session shows what a Claude agent does

  Claude Code tells of all that an agent does, as it happens: what it says and thinks, and each call of a
  tool, when it begins and when it ends.

  The worktree of the agent is /worktrees/tf-rate-limit. A path inside it is shown from there.

  Background:
    Given a Claude agent at work, under the setting "permissions: auto"

  Rule: A call of a tool is a line, with what tells most about it

    Scenario Outline: <what>
      When Claude Code tells of a call of the tool "<tool>" with:
        """
        <fields>
        """
      Then the session shows these calls:
        | tool   | line   |
        | <tool> | <line> |

      Examples:
        | what                                      | tool                   | fields                                                               | line                                   |
        | A command, and no path that came with it  | Bash                   | { "command": "npm test", "file_path": "README.md" }                  | npm test                               |
        | The path of a file that it reads          | Read                   | { "file_path": "/worktrees/tf-rate-limit/.github/workflows/ci.yml" } | .github/workflows/ci.yml               |
        | The path of a file that it edits          | Edit                   | { "file_path": "/worktrees/tf-rate-limit/.github/workflows/ci.yml" } | .github/workflows/ci.yml               |
        | The path of a file that it writes         | Write                  | { "file_path": "/worktrees/tf-rate-limit/.github/workflows/ci.yml" } | .github/workflows/ci.yml               |
        | All that a tool T-Flow does not know gets | mcp__github__push_file | { "file_path": "README.md", "force": true }                          | {"file_path":"README.md","force":true} |

  Rule: The line says how the call ended, and what came of it

    Scenario: A command says its exit code, and what it printed
      When Claude Code tells of the command "printf 'hello' > hello.txt && cat hello.txt", which a real agent ran
      Then the session shows these calls:
        | tool | line                                        | ended with | failed |
        | Bash | printf 'hello' > hello.txt && cat hello.txt | exit 0     | no     |
      And the call has this for its output:
        """
        hello
        """

    Scenario: A command that failed says so
      When Claude Code tells of the command "pnpm vitest run src/dlq", which failed
      Then the session shows these calls:
        | tool | line                    | ended with | failed |
        | Bash | pnpm vitest run src/dlq | exit 1     | yes    |
      And the call has this for its output:
        """
        Exit code 1
        FAIL  src/dlq/dlq.repository.test.ts > list
        """

    Scenario: An edit counts the lines that it added and took away, and shows them
      When Claude Code tells of an edit to the file "src/dlq/dlq.repository.ts"
      Then the session shows these calls:
        | tool | line                      | ended with | failed |
        | Edit | src/dlq/dlq.repository.ts | +2 −1      | no     |
      And the call has this for its change:
        """
        @@ -54,3 +54,4 @@
           async list(filter: DlqFilter = {}) {
        -    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);
        +    if (!filter.endpointId) return this.db.query(LIST_ALL, []);
        +    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);
           }
        """

  Rule: What is not a call of the agent's own is not shown as one

    Scenario: A call that a subagent made is under the one that started the subagent
      When Claude Code tells of a subagent that reviews the diff, and reads the file "src/export/csv-stream.ts"
      Then the session shows these calls:
        | tool  | line                                   | under                                  |
        | Agent | t-flow:code-reviewer · Review the diff |                                        |
        | Read  | src/export/csv-stream.ts               | t-flow:code-reviewer · Review the diff |

    Scenario: A task that the agent sets itself is on its todo list, and no call
      When Claude Code tells that the agent added the task "Add the token bucket"
      Then the todo list of the session is:
        | task                 | state   |
        | Add the token bucket | pending |
      And the session shows no call

    Scenario: Once the agent begins on a task, the list says so
      Given Claude Code told that the agent added the task "Add the token bucket"
      When Claude Code tells that the agent began on that task
      Then the todo list of the session is:
        | task                 | state   |
        | Add the token bucket | current |
      And the session shows no call

    Scenario: The call by which it hands its step over is no line: T-Flow shows the handoff itself
      When Claude Code tells of a call of the tool "mcp__t-flow__hand_over" with:
        """
        { "title": "Plan written" }
        """
      Then the session shows no call

  Rule: A subagent may go on in the background after the turn of its agent, and so do its calls

    Background:
      Given Claude Code told that the agent started the subagent "code-reviewer · Review the diff", which goes on in the background
      And Claude Code told that this subagent runs "pnpm vitest run"

    Scenario: A command that ends after that turn says how it ended
      Given its turn ended having read all that it was told
      When Claude Code tells that "pnpm vitest run" ended, and printed "47 passed"
      Then the session shows these calls:
        | tool  | line                            | under                           | ended with |
        | Agent | code-reviewer · Review the diff |                                 | no result  |
        | Bash  | pnpm vitest run                 | code-reviewer · Review the diff | exit 0     |
      And the last call to end has this for its output: "47 passed"

    Scenario: A command that nothing can come of any more is cut off, and one that has ended is not
      Given Claude Code told that "pnpm vitest run" ended, and printed "47 passed"
      And Claude Code told that this subagent runs "pnpm lint"
      And its turn ended having read all that it was told
      When Claude Code tells that nothing runs in the background any more
      Then the session shows these calls:
        | line                            | ended with |
        | code-reviewer · Review the diff | no result  |
        | pnpm vitest run                 | exit 0     |
        | pnpm lint                       | cut off    |

    Scenario: A call of the agent's own ends with its turn at the latest, and the subagent goes on
      Given Claude Code told that the agent itself runs "pnpm build"
      When its turn ends having read all that it was told
      Then the session shows these calls:
        | line                            | ended with  |
        | code-reviewer · Review the diff | no result   |
        | pnpm vitest run                 | nothing yet |
        | pnpm build                      | cut off     |

  Rule: A subagent that the agent waits for goes no further than the turn

    Scenario: When the turn ends in the middle of it, its command is cut off with it
      Given Claude Code told that the agent started the subagent "code-reviewer · Review the diff", and waits for it
      And Claude Code told that this subagent runs "pnpm vitest run"
      When its turn ends having read all that it was told
      Then the session shows these calls:
        | line                            | ended with |
        | code-reviewer · Review the diff | cut off    |
        | pnpm vitest run                 | cut off    |

    Scenario: Its command is cut off with the turn too when only the subagent itself was told to have ended
      Given Claude Code told that the agent started the subagent "code-reviewer · Review the diff", and waits for it
      And Claude Code told that this subagent runs "pnpm vitest run"
      And Claude Code told that this subagent ended, and reported "No findings."
      When its turn ends having read all that it was told
      Then the session shows these calls:
        | line                            | ended with |
        | code-reviewer · Review the diff | no result  |
        | pnpm vitest run                 | cut off    |

    Scenario: It is cut off with the turn though something else goes on in the background
      Given it left "npm run watch" running in the background
      And Claude Code told that the agent started the subagent "code-reviewer · Review the diff", and waits for it
      And Claude Code told that this subagent runs "pnpm vitest run"
      When its turn ends having read all that it was told
      Then the session shows these calls:
        | line                            | ended with |
        | code-reviewer · Review the diff | cut off    |
        | pnpm vitest run                 | cut off    |

    Scenario: Something else that ends in the background cuts nothing of it off
      Given it left "npm run watch" running in the background
      And Claude Code told that the agent started the subagent "code-reviewer · Review the diff", and waits for it
      And Claude Code told that this subagent runs "pnpm vitest run"
      When Claude Code tells that nothing runs in the background any more
      Then the session shows these calls:
        | line                            | ended with  |
        | code-reviewer · Review the diff | nothing yet |
        | pnpm vitest run                 | nothing yet |

  Rule: What the agent thinks is kept, with how long that took

    Scenario: The time runs from the last thing that Claude Code told
      When Claude Code tells 4 seconds later that the agent thought "The file is written, so the next step is the handover."
      Then the session shows that the agent thought for 4 seconds: "The file is written, so the next step is the handover."
