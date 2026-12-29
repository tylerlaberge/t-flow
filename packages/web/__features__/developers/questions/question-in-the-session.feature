Feature: A question of an agent stands in its session, with the answers as buttons

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: It appears where the agent asked it
    Given the human is on the page of the work
    When its agent asks "KMS key IDs are written to the debug log. Fix that here?", with the detail "The fix is one line in the shared logger." and these answers:
      | Fix it here            |
      | File a follow-up issue |
      | Leave it as it is      |
    Then the session has the card of the question "KMS key IDs are written to the debug log. Fix that here?"
    And the card says "The fix is one line in the shared logger."
    And the card has these buttons, and no other:
      | Fix it here            |
      | File a follow-up issue |
      | Leave it as it is      |
    And the card says "Or answer in your own words below."

  Rule: Until it is answered, all of the page says that the human is asked

    Background:
      Given its agent asked "Fix that here, or as a follow-up?", with these answers:
        | Fix it here            |
        | File a follow-up issue |

    Scenario: The head of the page says so, and the line over the session, the timeline and the list of all work
      When the human opens the page of the work
      Then the head of the page says "Your turn"
      And the line over the session is "asking you", and for how long
      And the timeline says of the step "Implement": "Asking you a question"
      And the list of all work says of it "Answer a question"

    Scenario: The box under the session is there to answer
      When the human opens the page of the work
      Then the box is called "Answer the agent", and says "Answer in your own words."
      And the session has the button "Answer"

    Scenario: The tab for the handoff says that there is a question, and nothing to approve
      When the human opens the tab "Handoff" of the work
      Then the open tab says "Nothing here is waiting on your approval."
      And the open tab says "The agent has a question for you in the session."

    Scenario: From the board, "Answer" leads to the question
      Given an agent at work on "Dead-letter queue: replay selected"
      And its agent asked "One request per letter, or one for all?", with these answers:
        | One per letter |
        | One for all    |
      And the human is on the board
      When the human follows the link "Answer" on the row "Dead-letter queue: replay selected"
      Then the page of the work is open
      And the card is in view
