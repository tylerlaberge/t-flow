Feature: A message that nobody could make use of is refused

  Scenario: One with no words
    Given work whose agent is on the step "Write the plan"
    When the human writes nothing but spaces to the agent
    Then the request is refused with status 400 and the code "invalid_input"
    And its agent has read no message

  Scenario: One to work that is done
    Given work whose agent is on the step "Write the plan"
    And each step of the work was handed over or approved, to the end
    When the human writes "One more thing." to the agent
    Then the request is refused with status 409 and the code "work_done"

  Scenario: One to work that does not exist
    When the human writes to the agent of work that does not exist
    Then the request is refused with status 404 and the code "not_found"
