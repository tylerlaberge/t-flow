Feature: What comes of a request that the human let go of is not shown

  Whoever shuts the form while Claude writes lets go of the request. An answer may be on its way all the
  same.

  Here the form is by itself, with no page and with a server that answers when the scenario says so.

  Scenario: The request ends when the form is shut, and an answer that still comes changes nothing
    Given the human asked for a flow in the form, and shut it before the answer came
    When the answer comes, with a flow
    Then the server was told that nobody waits for the request
    And the form has no flow, and does not wait for Claude

  Scenario: The form that was opened since says nothing of how the request ended
    Given the human asked for a flow in the form, and shut it before the answer came
    And the human opened the form again
    When the request fails, since the server cannot be reached
    Then the form tells no problem

  Scenario: Nor does it show the flow that was asked for before
    Given the human asked for a flow in the form, and shut it before the answer came
    And the human opened the form again
    When the answer comes, with a flow
    Then the form has no flow, and does not wait for Claude
