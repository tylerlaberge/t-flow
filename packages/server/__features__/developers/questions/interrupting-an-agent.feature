Feature: The human can interrupt an agent, which waits for them from then on

  Scenario: The agent stops, and waits for their next message
    Given work whose agent is on the step "Write the plan"
    When the human interrupts the agent
    Then its agent waits for a reply to "You interrupted the agent. It waits for your next message."
    And the last marks in the session are:
      | mark        |
      | interrupted |
    And its agent does nothing any more

  Scenario: It goes on with that message
    Given work whose agent is on the step "Write the plan"
    And the human interrupted the agent
    When the human writes "Mind the changelog." to the agent
    Then the work is now working
    And its agent has read these messages of the human:
      | Mind the changelog. |
    And its agent goes on
