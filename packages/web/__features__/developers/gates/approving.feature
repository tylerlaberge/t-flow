Feature: The human approves on the page of the work

  Scenario: The work moves on, and the human is told what the agent is starting
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    When the human presses "Approve" under the handoff
    Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
    And the head of the page says "Agent"
    And the timeline on the page says "GitHub issue flow: stage 2 of 5, TDD. Agent working: Write the tests first."
    And the work is on the step "Write the tests first", in cycle 1, with its agent working

  Scenario: A note that they wrote reaches the agent
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And the human wrote the note "Good. Let requests through when Redis is down."
    When the human presses "Approve" under the handoff
    Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
    And its agent was told "Good. Let requests through when Redis is down."

  Scenario: Two keys do it as well
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    When the human presses Command and Enter, or Control and Enter where there is no Command
    Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
    And the work is on the step "Write the tests first", in cycle 1, with its agent working

  Rule: After a decision the human is offered the next thing that waits on them

    Scenario: The offer leads to it
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And work "CSV export for the delivery log" that waits at the gate "Review the tests"
      And the human is on the page of "Rate-limit the events API"
      And the human pressed "Approve" under the handoff
      And the human is offered "Next: Review the tests"
      When the human follows that offer
      Then the heading of the page is "CSV export for the delivery log"
      And under the handoff are these buttons:
        | Request changes |
        | Approve         |

    Scenario: Of several, it is the one that has waited longest
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And work "CSV export for the delivery log" that waits at the gate "Review the tests"
      And work "Endpoint settings" that waits at the gate "Approve the code"
      And the human is on the page of "Rate-limit the events API"
      When the human presses "Approve" under the handoff
      Then the human is offered "Next: Review the tests"

    Scenario: Where nothing else waits, nothing is offered
      Given work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      When the human presses "Approve" under the handoff
      Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
      And the human is offered nothing next

  Rule: Where the approval is refused, the human sees why

    Scenario: The reason stands under the handoff, as something that went wrong
      Given work that waits at the gate "Approve the plan"
      And T-Flow will refuse the approval, and say "This work waits for nobody."
      And the human is on the page of the work
      When the human presses "Approve" under the handoff
      Then "This work waits for nobody." stands there in the red of what went wrong, with no bar at its left
