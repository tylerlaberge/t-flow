Feature: The human can write to an agent at any time while it works

  Nothing has to be stopped for that. The agent reads the message as soon as it can.

  Background:
    Given work whose agent is on the step "Write the plan"

  Scenario: Between two tool calls the agent reads it at once
    When the human writes "Cap a single replay at 500 deliveries." to the agent
    Then that message was read at once
    And its agent has read these messages of the human:
      | Cap a single replay at 500 deliveries. |

  Scenario: While a tool call runs it is queued, and the human is told so
    Given its agent started the tool call "Bash pnpm vitest run src/dlq"
    When the human writes "Cap a single replay at 500 deliveries." to the agent
    Then that message is queued
    And its agent has read no message

  Scenario: The agent reads a queued message right after the call, and then it waits no more
    Given its agent started the tool call "Bash pnpm vitest run src/dlq"
    And the human wrote "Cap a single replay at 500 deliveries." to the agent, which cannot read it yet
    When that tool call ends with the result "exit 0"
    Then the session ends with these lines:
      | what                       | words                                  |
      | the agent made a tool call | Bash pnpm vitest run src/dlq           |
      | the human wrote            | Cap a single replay at 500 deliveries. |
    And no message waits to be read

  Scenario: It reads queued messages in the order in which they were written
    Given its agent started the tool call "Bash pnpm vitest run src/dlq"
    And the human wrote "Cap a single replay at 500 deliveries." to the agent, which cannot read it yet
    And the human wrote "And answer 422 above that." to the agent, which cannot read it yet
    When that tool call ends
    Then its agent has read these messages of the human:
      | Cap a single replay at 500 deliveries. |
      | And answer 422 above that.             |

  Scenario: A message does not move the work
    When the human writes "Cap a single replay at 500 deliveries." to the agent
    Then the work is on the step "Write the plan" of the stage "Plan", in cycle 1
    And its agent is working

  Scenario: A file that goes with a message becomes a file of the work
    Given the work came to the step "Write the tests first"
    When the human writes "The badge should look like this." to the agent, with the file "degraded-badge-sketch.png"
    Then the message "The badge should look like this." in the session has the file "degraded-badge-sketch.png", which the human added
    And the files of the work are:
      | name                      | added by  | stage | cycle |
      | degraded-badge-sketch.png | the human | TDD   | 1     |

  Rule: Only a call of the agent's own keeps a message from it

    A subagent may go on in the background while its agent does something else, or rests. What it is in the
    middle of is no reason for the agent not to read.

    Scenario: While only a subagent in the background runs a command, the agent reads it at once
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm vitest run"
      When the human writes "Cap a single replay at 500 deliveries." to the agent
      Then that message was read at once
      And its agent has read these messages of the human:
        | Cap a single replay at 500 deliveries. |
      And the tool calls of the session stand like this:
        | call                                  | state   |
        | Agent code-reviewer · Review the diff | done    |
        | Bash pnpm vitest run                  | running |

    Scenario: So does an agent that has ended its turn, and waits for its subagent
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And that subagent started the tool call "Bash pnpm vitest run"
      And its agent ended its turn, and waits for that subagent
      When the human writes "Cap a single replay at 500 deliveries." to the agent
      Then that message was read at once
      And its agent has read these messages of the human:
        | Cap a single replay at 500 deliveries. |

    Scenario: So does an agent at a gate, whose subagent went on after the handoff
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And its agent handed over "Plan written"
      And that subagent started the tool call "Bash pnpm vitest run"
      When the human writes "Why Redis and not an in-memory bucket?" to the agent
      Then that message was read at once
      And its agent has read these messages of the human:
        | Why Redis and not an in-memory bucket? |
      And the work still waits at the gate "Approve the plan", in cycle 1

    Scenario: It reads a queued message right after its own call, though a subagent is still in the middle of one
      Given its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
      And its agent started the tool call "Bash pnpm vitest run src/dlq"
      And the human wrote "Cap a single replay at 500 deliveries." to the agent, which cannot read it yet
      And that subagent started the tool call "Bash pnpm lint"
      When the tool call "Bash pnpm vitest run src/dlq" ends with the result "exit 0"
      Then its agent has read these messages of the human:
        | Cap a single replay at 500 deliveries. |
      And no message waits to be read
      And the tool calls of the session stand like this:
        | call                                  | state   |
        | Agent code-reviewer · Review the diff | done    |
        | Bash pnpm vitest run src/dlq          | done    |
        | Bash pnpm lint                        | running |

    Scenario: A subagent that the agent waits for is a call of its own, and keeps the message until it is done
      Given its agent started the tool call "Agent code-reviewer · Review the diff"
      And the call "Read src/export/csv-stream.ts" was made inside of "Agent code-reviewer · Review the diff"
      When the human writes "Cap a single replay at 500 deliveries." to the agent
      Then that message is queued
      And its agent has read no message
      When the tool call "Agent code-reviewer · Review the diff" ends with the result "3 findings"
      Then its agent has read these messages of the human:
        | Cap a single replay at 500 deliveries. |
