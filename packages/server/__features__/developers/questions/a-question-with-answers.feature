Feature: An agent can ask the human a question, with answers to pick from

  The work is in the hands of the human until they answer. The agent keeps its place meanwhile, so that it can go
  on at once.

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: The human is asked, and told all that the agent says of it
    When its agent asks "KMS key IDs are written to the debug log. Fix that here?", with the detail "The fix is one line in the shared logger." and these answers:
      | Fix it here            |
      | File a follow-up issue |
      | Leave it as it is      |
    Then the work waits for an answer of the human on the step "Implement"
    And the human is asked "KMS key IDs are written to the debug log. Fix that here?", with the detail "The fix is one line in the shared logger." and these answers:
      | Fix it here            |
      | File a follow-up issue |
      | Leave it as it is      |
    And the work says that this is happening now: "KMS key IDs are written to the debug log. Fix that here?"

  Scenario: The step of the agent is marked as asking
    When its agent asks "Fix that here, or as a follow-up?", with these answers:
      | Fix it here            |
      | File a follow-up issue |
    Then the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | done        |
      | Approve the plan          | done        |
      | Write the tests first     | done        |
      | Review the tests          | done        |
      | Implement                 | asking      |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |

  Scenario: The agent keeps its place while it waits
    When its agent asks "Fix that here, or as a follow-up?", with these answers:
      | Fix it here            |
      | File a follow-up issue |
    Then its agent still asks "Fix that here, or as a follow-up?"
    And 1 agent runs

  Rule: An answer sets the agent to work again

    Background:
      Given its agent asked "Fix that here, or as a follow-up?", with these answers:
        | Fix it here            |
        | File a follow-up issue |
        | Leave it as it is      |

    Scenario: The human picks one of the answers
      When the human answers with the option "File a follow-up issue"
      Then the session has the answer "File a follow-up issue" to it
      And the work is on the step "Implement" of the stage "Develop", in cycle 1
      And its agent is working
      And it needs nothing of the human
      And no question is open

    Scenario: The agent hears the answer, and goes on
      When the human answers with the option "Fix it here"
      Then its agent goes on
      And 1 agent runs

    Scenario: The human answers in their own words
      When the human answers in their own words "Fix it here, but in its own commit."
      Then the session has the answer "Fix it here, but in its own commit." to it
      And its agent is working

    Scenario: The question stays in the session, with its answer
      Given the last line of the session is the question "Fix that here, or as a follow-up?", with no answer yet
      When the human answers with the option "Fix it here"
      Then that same line now has the answer "Fix it here"

    Scenario: What the human writes to the agent meanwhile is the answer
      When the human writes "Follow-up. It touches billing and audit too." to the agent
      Then that message was read at once
      And the session has the answer "Follow-up. It touches billing and audit too." to it
      And the session has no message of the human
      And its agent is working
      And no question is open

    Scenario: Until then the agent does nothing more
      When its agent tries to say "I will fix it here."
      Then the request is refused with status 409 and the code "not_working"
      And its agent still asks "Fix that here, or as a follow-up?"
