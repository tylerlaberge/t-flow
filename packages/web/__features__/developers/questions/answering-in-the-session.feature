Feature: The human answers an agent where it asked

  Background:
    Given work whose agent is on the step "Implement"
    And its agent asked "Fix that here, or as a follow-up?", with these answers:
      | Fix it here            |
      | File a follow-up issue |
      | Leave it as it is      |
    And the human is on the page of the work

  Scenario: A click on an answer is recorded, and the agent goes on
    When the human presses "File a follow-up issue" on the card
    Then in place of the card a line says that the human answered "File a follow-up issue"
    And the line over the session is "working · Implement", and for how long
    And the agent is at work

  Scenario: The number keys pick an answer
    When the human picks an answer with the key "2"
    Then in place of the card a line says that the human answered "File a follow-up issue"

  Scenario: The human answers in their own words, and the box is for messages again
    When the human sends "Fix it here, but in its own commit." from the box
    Then in place of the card a line says that the human answered "Fix it here, but in its own commit."
    And the box is called "Message the agent", and says "Message the agent. It is working, so your message will queue."

  Scenario: The line of an answered question opens to what was asked
    Given the human pressed "Fix it here" on the card
    And in place of the card a line says that the human answered "Fix it here"
    And the session does not show "Fix that here, or as a follow-up?"
    When the human opens the line that says that they answered "Fix it here"
    Then the session shows "Fix that here, or as a follow-up?"
