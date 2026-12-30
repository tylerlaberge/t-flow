Feature: An agent asks the human before it does what it is not allowed to do unasked

  A permission is asked like a question: the work is in the hands of the human until they answer.

  Background:
    Given work whose agent is on the step "Write the tests first"

  Scenario: The human is asked, and told what the agent wants to run
    When its agent asks to be allowed "Bash gh pr create --draft --title 'Retry deliveries'", with these answers:
      | Allow once                |
      | Always allow gh pr create |
      | Deny                      |
    Then the work waits for an answer of the human on the step "Write the tests first"
    And the human is asked to allow "Bash gh pr create --draft --title 'Retry deliveries'", with these answers:
      | Allow once                |
      | Always allow gh pr create |
      | Deny                      |

  Scenario: The whole call is kept, and is there again after a crash
    Given its agent asked to be allowed "Write ci.yml", a call that says more:
      | puts in                  | on: push\n              |
      | Claude Code asks because | It is a sensitive file. |
    When T-Flow is killed, and starts again
    Then the human is asked to allow "Write ci.yml", and told all of that call, in the session too:
      | puts in                  | on: push\n              |
      | Claude Code asks because | It is a sensitive file. |
    And the work says that this is happening now: "Write ci.yml"

  Scenario: The agent goes on with the answer, which stays in the session
    Given its agent asked to be allowed "Bash gh pr create --draft"
    When the human answers with the option "Allow once"
    Then its agent is working
    And the session has the permission for "Bash gh pr create --draft", answered with "Allow once"

  Scenario: The human can deny it, and say what to do instead
    Given its agent asked to be allowed "Bash gh pr create --draft"
    When the human answers in their own words "No. Push the branch and I will open it."
    Then its agent is working
    And the session has the permission for "Bash gh pr create --draft", answered with "No. Push the branch and I will open it."
