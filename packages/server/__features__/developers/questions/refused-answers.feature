Feature: An answer that does not answer a question is refused

  Scenario: One that is none of the answers offered
    Given work whose agent is on the step "Implement"
    And its agent asked "Fix that here, or as a follow-up?", with these answers:
      | Fix it here            |
      | File a follow-up issue |
    When the human answers with the option "Something else"
    Then the request is refused with status 400 and the code "invalid_input"
    And its agent still asks "Fix that here, or as a follow-up?"
    And the question is still open

  Scenario: One with no words
    Given work whose agent is on the step "Implement"
    And its agent asked "Fix that here, or as a follow-up?", with these answers:
      | Fix it here            |
      | File a follow-up issue |
    When the human answers with spaces
    Then the request is refused with status 400 and the code "invalid_input"
    And its agent still asks "Fix that here, or as a follow-up?"

  Scenario: One to an agent that asked nothing
    Given work whose agent is on the step "Implement"
    When the human answers in their own words "Yes."
    Then the request is refused with status 409 and the code "no_question"

  Scenario: A second one to the same question
    Given work whose agent is on the step "Implement"
    And its agent asked "Fix that here, or as a follow-up?", with these answers:
      | Fix it here       |
      | Leave it as it is |
    And the human answered with the option "Fix it here"
    When the human answers with the option "Leave it as it is"
    Then the request is refused with status 409 and the code "no_question"
    And the session has the answer "Fix it here" to it
