Feature: A handoff opens a gate where the next step is the human's

  An agent ends its step by handing its work over. Where the next step of the flow is the human's, the
  work stops there. That is a gate, and nothing moves past it by itself.

  Scenario: The work stops at the gate and needs the human, and its agent gives up its place
    Given work whose agent is on the step "Write the plan"
    When its agent hands over "Plan: rate-limit the events API per API key"
    Then the work waits for the human at the gate "Approve the plan" of the stage "Plan"
    And 0 agents run

  Scenario: The human has everything to judge that the agent handed over
    Given work whose agent is on the step "Write the plan"
    When its agent hands over this:
      | title   | Plan: rate-limit the events API per API key                                 |
      | brief   | Token bucket in Redis, 5 files, 2 open questions                            |
      | summary | ## Goal\n\nHold `POST /v1/events` to **600 requests a minute** per API key. |
      | link    | plan.md: https://github.com/quietloop/switchyard/blob/tf/plan.md            |
    Then the handoff to judge is this:
      | title   | Plan: rate-limit the events API per API key                                 |
      | brief   | Token bucket in Redis, 5 files, 2 open questions                            |
      | summary | ## Goal\n\nHold `POST /v1/events` to **600 requests a minute** per API key. |
      | link    | plan.md: https://github.com/quietloop/switchyard/blob/tf/plan.md            |
    And that handoff is of the step "Write the plan" of the stage "Plan", in cycle 1
    And nobody has decided on that handoff yet

  Rule: The one line that a piece of work says of itself is the brief of the handoff

    Scenario: The brief is what happens now
      Given work whose agent is on the step "Write the plan"
      When its agent hands over this:
        | title | Plan: rate-limit the events API per API key      |
        | brief | Token bucket in Redis, 5 files, 2 open questions |
      Then the work says that this is happening now: "Token bucket in Redis, 5 files, 2 open questions"

    Scenario: A handoff without a brief is told by its title
      Given work whose agent is on the step "Write the plan"
      When its agent hands over "Plan: rate-limit the events API per API key"
      Then the work says that this is happening now: "Plan: rate-limit the events API per API key"

  Rule: An agent hands over with a title, and only while it is on a step

    Scenario: A handoff without a title is refused, and the agent is still on its step
      Given work whose agent is on the step "Write the plan"
      When its agent tries to hand over its step with no title
      Then the request is refused with status 400 and the code "invalid_input"
      And the work is on the step "Write the plan" of the stage "Plan", in cycle 1
      And its agent is working

    Scenario: No agent hands over while the human decides
      Given work that waits at the gate "Approve the plan"
      When its agent tries to hand over "A second plan"
      Then the request is refused with status 409 and the code "not_working"
      And the work still waits at the gate "Approve the plan", in cycle 1
      And the handoff to judge is "Write the plan: handed over"

    Scenario: Not even one that answers a message of the human's there
      Given work that waits at the gate "Approve the plan"
      And the human wrote "Why Redis?" to the agent, which read it
      When its agent tries to hand over "A second plan"
      Then the request is refused with status 409 and the code "not_working"
      And the work still waits at the gate "Approve the plan", in cycle 1
      And the handoff to judge is "Write the plan: handed over"

    Scenario: Nor does a second handoff pass the gate that the first one opened while it was on its way
      Given work by itself, that waits at the gate "Judge it"
      When a handoff arrives that its agent made before that gate opened
      Then that handoff is refused with the code "not_working"
      And the work by itself still waits at the gate "Judge it"

    Scenario: No agent hands over once the work is finished
      Given work whose agent is on the step "Write the plan"
      And each step of the work was handed over or approved, to the end
      When its agent tries to hand over "One more thing"
      Then the request is refused with status 409 and the code "not_working"
      And the work is done, in cycle 1
