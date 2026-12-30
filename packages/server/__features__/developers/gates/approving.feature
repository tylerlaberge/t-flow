Feature: The human approves at a gate, and the work goes on

  Scenario: The next step starts, with nothing left to judge
    Given work that waits at the gate "Approve the plan"
    When the human approves
    Then the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
    And its agent is working
    And it needs nothing of the human
    And there is no handoff to judge
    And the answer to the request says the same of the work

  Scenario: The agent is told its next step, and what the flow says of it
    Given work that waits at the gate "Approve the plan"
    When the human approves
    Then the last thing its agent was told contains each of these:
      | Write the tests first          |
      | Use the tdd skill, first half. |

  Scenario: The agent is told the note that the human approved with
    Given work that waits at the gate "Approve the plan"
    When the human approves with the note "Good. Let requests through when Redis is down."
    Then the last thing its agent was told contains each of these:
      | Good. Let requests through when Redis is down. |

  Scenario: The handoff that was judged carries the decision and its note
    Given work that waits at the gate "Approve the plan"
    When the human approves with the note "Good."
    Then the handoff of the step "Write the plan" was approved with the note "Good."

  Scenario: Where the next step is the human's too, the work waits there, with nothing to judge
    Given work that waits at the gate "Approve the code"
    When the human approves
    Then the work waits for the human at the gate "Merge" of the stage "Merge"
    And there is no handoff to judge
    And the handoff of the step "Run the code-review agent" was approved with no note

  Rule: Only an open step of the human's can be approved

    Scenario: While the agent is on its step, there is nothing to approve
      Given work whose agent is on the step "Write the plan"
      When the human approves
      Then the request is refused with status 409 and the code "not_waiting"
      And the work is on the step "Write the plan" of the stage "Plan", in cycle 1

    Scenario: Work that does not exist is not found
      When the human approves work that does not exist
      Then the request is refused with status 404 and the code "not_found"
