Feature: An agent that stopped before its step was done is shown as waiting for a reply

  Background:
    Given an agent at work on "Dead-letter queue: replay selected"
    And that agent said "One request per letter, or one for all?", and stopped

  Scenario: Its page says so, with the last thing that it said
    When the human opens the page of the work
    Then the head of the page says "Your turn"
    And the line over the session is "waiting for your reply", and for how long
    And the session shows that the agent said "One request per letter, or one for all?"
    And the session has the button "Send"

  Scenario: A reply sets it to work again
    Given the human is on the page of the work
    When the human sends "One for all." from the box
    Then the session shows "One for all." as the human's message
    And the line over the session is "working · Write the plan", and for how long

  Scenario: The board shows what it said, and leads to the reply
    When the human opens the board
    Then "Needs you" has the row "Dead-letter queue: replay selected", which tells "One request per letter, or one for all?"
    And the row "Dead-letter queue: replay selected" has the link "Answer"
