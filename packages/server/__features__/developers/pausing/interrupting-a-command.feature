Feature: An agent that the human interrupts drops what it is doing, and keeps its step

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: Its command is cut off, and the work waits for the human on the same step
    Given its agent started the tool call "Bash pnpm vitest run"
    When the human interrupts the agent
    Then the work waits for an answer of the human on the step "Implement"
    And its agent waits for a reply to "You interrupted the agent. It waits for your next message."
    And the session has one line for that call, which says:
      | call  | Bash pnpm vitest run |
      | state | interrupted          |
    And the session ends with this line:
      | what                            |
      | the human interrupted the agent |

  Scenario: Their next message sets it to work again on that step
    Given the human interrupted the agent
    When the human writes "Run only the replay tests." to the agent
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And its agent has read these messages of the human:
      | Run only the replay tests. |
