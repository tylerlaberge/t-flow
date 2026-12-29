Feature: Work goes round as often as the human sends it back

  Scenario: Each request for changes starts another cycle
    Given work that waits at the gate "Approve the plan"
    And the human asked for changes with the note "Use a token bucket."
    And the work came to the gate "Approve the plan"
    When the human asks for changes with the note "Per API key, not per workspace."
    Then the work is on the step "Write the plan" of the stage "Plan", in cycle 3
    And the work says that it was sent back from "Approve the plan" to "Plan", in cycle 2

  Scenario: Work that was sent back can still be finished
    Given work that waits at the gate "Approve the code"
    And the human asked for changes with the note "Replay must be idempotent."
    When each step after that is handed over or approved
    Then the work is done, in cycle 2

  Scenario: The handoffs of every cycle can still be read, the newest first
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan written"
    And the human asked for changes with the note "Replays must keep their key."
    When its agent hands over "Plan revised: replays keep their key"
    Then the handoffs of the work are, from the newest:
      | cycle | title                                |
      | 2     | Plan revised: replays keep their key |
      | 1     | Plan written                         |

  Scenario: The open gate shows the handoff of the current cycle
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan written"
    And the human asked for changes with the note "Replays must keep their key."
    When its agent hands over "Plan revised: replays keep their key"
    Then the handoff to judge is "Plan revised: replays keep their key"
