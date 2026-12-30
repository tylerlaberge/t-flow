Feature: The history of a piece of work

  The history tells what happened, cycle by cycle, and who did it: "you" are the human.

  Scenario: Each cycle is listed, the newest first, and the current one is marked
    Given work that waits at the gate "Review the tests"
    When the human asks for changes with the note "Replay must be idempotent."
    Then the history of the work lists these cycles:
      | cycle | current |
      | 2     | yes     |
      | 1     | no      |

  Scenario: A cycle tells what happened in it, from the newest back to the adding of the work
    Given work that waits at the gate "Approve the plan"
    And the human approved with the note "Good."
    And the work came to the gate "Review the tests"
    When the human asks for changes with the note "Replay must be idempotent."
    Then cycle 1 of the history tells, from the newest:
      | what              | step                  | by    | note                       |
      | changes-requested | Review the tests      | you   | Replay must be idempotent. |
      | step-done         | Write the tests first | agent |                            |
      | approved          | Approve the plan      | you   | Good.                      |
      | step-done         | Write the plan        | agent |                            |
      | added             |                       | you   |                            |

  Scenario: The current cycle ends with what happens now
    Given work that waits at the gate "Review the tests"
    When the human asks for changes with the note "Replay must be idempotent."
    Then cycle 2 of the history tells, from the newest:
      | what | stage | step           |
      | now  | Plan  | Write the plan |

  Scenario: A decision leads to the handoff that was judged
    Given work whose agent is on the step "Write the plan"
    And its agent handed over "Plan written"
    When the human approves
    Then the approval in the history leads to the handoff "Plan written"

  Scenario: A step of the human's own is told as marked done
    Given work that waits at the gate "Merge"
    When the human approves
    Then the newest entry of the history is:
      | what        | step  | by  |
      | marked-done | Merge | you |
