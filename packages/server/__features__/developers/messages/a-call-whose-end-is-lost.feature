Feature: A tool call whose end never came holds no message back for good

  It can happen that T-Flow is never told how a call ended. Once the agent has ended its turn, nothing can come
  of that call any more: it was cut off, and the agent is free to read.

  Background:
    Given work whose agent is on the step "Write the plan"
    And its agent started the tool call "Bash pnpm vitest run src/dlq"

  Scenario: The session shows the call as cut off once the turn is over
    When its agent ends its turn without handing over
    Then the session has one line for that call, which says:
      | call  | Bash pnpm vitest run src/dlq |
      | state | interrupted                  |

  Scenario: After that the agent reads the next message at once, as if the call had ended
    Given its agent ended its turn without handing over
    And the human wrote "Go on with the queue." to the agent, which read it
    And its agent made the tool call "Read src/dlq/dlq.repository.ts"
    When the human writes "Then do the limiter." to the agent
    Then that message was read at once
    And its agent has read these messages of the human:
      | Go on with the queue. |
      | Then do the limiter.  |

  Scenario: At a gate, what the human wrote goes in when the agent has ended its turn
    Given the work came to the gate "Approve the plan"
    And the human wrote "Why Redis and not an in-memory bucket?" to the agent, which read it
    And its agent made the tool call "Read src/limits/bucket.ts"
    And the human writes "And who empties it?" to the agent
    When its agent ends its turn without handing over
    Then its agent has read these messages of the human:
      | Why Redis and not an in-memory bucket? |
      | And who empties it?                    |
    And no message waits to be read
    And the tool calls of the session stand like this:
      | call                         | state       |
      | Bash pnpm vitest run src/dlq | interrupted |
      | Read src/limits/bucket.ts    | done        |
    And the work still waits at the gate "Approve the plan", in cycle 1
