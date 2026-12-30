Feature: A real Claude writes a flow from what the human describes

  Background:
    Given T-Flow runs real agents

  Scenario: A description in three sentences becomes a flow that T-Flow can run
    When the human describes a flow to the real Claude:
      """
      A bug fix. The agent reproduces the bug in a failing test, then fixes it. I look the fix over, and when I ask for changes the agent fixes it again.
      """
    Then the draft has at least 2 steps of the agent's
    And the last step of the draft is the human's
    And each step of the agent's in the draft says what to do

  Scenario: What it wrote can be added to the flows, for work to follow
    Given the human described a flow to the real Claude:
      """
      A one-off task I describe in words. The agent does it and I confirm the result.
      """
    When the human adds what the real Claude wrote to the flows
    Then T-Flow has that flow, and finds nothing wrong with the flows file
    And that flow takes a description
