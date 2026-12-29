Feature: An agent that stops before its step is done has the human reply, unless it goes on by itself

  Scenario: The human is asked with the last thing that it said, and has nothing to pick from
    Given work whose agent is on the step "Implement"
    And its agent said "The replay endpoint needs a decision: one request per letter, or one for all?"
    When its agent ends its turn without handing over
    Then the work waits for an answer of the human on the step "Implement"
    And its agent waits for a reply to "The replay endpoint needs a decision: one request per letter, or one for all?"

  Scenario: A reply sets it to work again, on the same step
    Given work whose agent is on the step "Implement"
    And its agent said "One request per letter, or one for all?"
    And its agent ended its turn without handing over
    When the human writes "One for all." to the agent
    Then the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And its agent has read these messages of the human:
      | One for all. |

  Scenario: Once it has its reply it can hand over
    Given work whose agent is on the step "Write the plan"
    And its agent said "Per API key or per workspace?"
    And its agent ended its turn without handing over
    And the human wrote "Per API key." to the agent, which read it
    When its agent hands over "Plan: a bucket per API key"
    Then the work waits at the gate "Approve the plan", in cycle 1
    And the handoff to judge is "Plan: a bucket per API key"

  Rule: An agent goes on by itself when a command that it left running has ended

    Scenario: It is at work again, and needs no reply
      Given work whose agent is on the step "Implement"
      And its agent said "The checks run. I wait for them to end."
      And its agent ended its turn without handing over
      When its agent goes on by itself
      Then the work is on the step "Implement" of the stage "Develop", in cycle 1
      And its agent is working
      And it needs nothing of the human
      And no question is open

    Scenario: It can hand its step over then
      Given work whose agent is on the step "Write the plan"
      And its agent ended its turn without handing over
      And its agent went on by itself
      When its agent hands over "Plan: a bucket per API key"
      Then the work waits at the gate "Approve the plan", in cycle 1
      And the handoff to judge is "Plan: a bucket per API key"

    Scenario: A question that it had asked stays open
      Given work whose agent is on the step "Implement"
      And its agent asked "Fix that here, or as a follow-up?", with these answers:
        | Fix it here            |
        | File a follow-up issue |
      When its agent goes on by itself
      Then its agent still asks "Fix that here, or as a follow-up?"
      And the question is still open

    Scenario: Work that the human paused stays paused
      Given work whose agent is on the step "Implement"
      And its agent ended its turn without handing over
      And that agent is paused
      When its agent goes on by itself
      Then the work is now paused
