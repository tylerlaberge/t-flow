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
