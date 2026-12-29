Feature: The human asks for changes at a gate

  At a gate the human may ask for changes in place of approving. The work then goes back to an
  earlier stage and goes round again: a new cycle.

  The work here follows the flow "GitHub issue", which sends work back to its stage "Plan".

  Rule: The work goes round again from the stage its flow names

    Scenario: The work goes back to that stage, as the next cycle
      Given work that waits at the gate "Review the tests"
      When the human asks for changes with the note "Replay must be idempotent."
      Then the work is on the step "Write the plan" of the stage "Plan", in cycle 2
      And its agent is working
      And it needs nothing of the human
      And the answer to the request says the same of the work

    Scenario: Every other step of the new cycle is still to do
      Given work that waits at the gate "Approve the code"
      When the human asks for changes with the note "Replay must be idempotent."
      Then the steps of the work stand like this:
        | step                      | state       |
        | Write the plan            | working     |
        | Approve the plan          | not-started |
        | Write the tests first     | not-started |
        | Review the tests          | not-started |
        | Implement                 | not-started |
        | Run the code-review agent | not-started |
        | Approve the code          | not-started |
        | Merge                     | not-started |

  Rule: What was decided stays on record

    Scenario: The work says which gate sent it back, and where to
      Given work that waits at the gate "Approve the code"
      When the human asks for changes with the note "Replay must be idempotent."
      Then the work says that it was sent back from "Approve the code" to "Plan", in cycle 1

    Scenario: The handoff that was judged carries the decision and its note
      Given work that waits at the gate "Review the tests"
      When the human asks for changes with the note "Replay must be idempotent."
      Then the handoff of the step "Write the tests first" was answered with a request for changes, with the note "Replay must be idempotent."

    Scenario: Work that was never sent back says so
      Given work that waits at the gate "Review the tests"
      Then the work says that it was never sent back
      And the work is in cycle 1

  Rule: A request that cannot be met is refused, and changes nothing

    Scenario Outline: A request with <note> is refused, and the gate stays open
      Given work that waits at the gate "Approve the plan"
      When the human asks for changes with <note>
      Then the request is refused with status 400 and the code "note_required"
      And the work still waits at the gate "Approve the plan", in cycle 1

      Examples:
        | note             |
        | no note          |
        | a note of spaces |

    Scenario: The gate of a step that never goes back takes no request for changes
      Given work that waits at the gate "Merge"
      When the human asks for changes with the note "Replay must be idempotent."
      Then the request is refused with status 409 and the code "cannot_go_back"
      And the work still waits at the gate "Merge", in cycle 1

    Scenario: Changes can be asked for only while a gate is open
      Given work whose agent is on the step "Implement"
      When the human asks for changes with the note "Replay must be idempotent."
      Then the request is refused with status 409 and the code "not_waiting"
      And the work is on the step "Implement" of the stage "Develop", in cycle 1
