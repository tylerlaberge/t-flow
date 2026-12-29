Feature: The human can take back a message that the agent has not read yet

  Background:
    Given work whose agent is on the step "Write the plan"

  Scenario: The agent never reads it
    Given its agent started the tool call "Bash pnpm vitest run src/dlq"
    And the human wrote "Also add the endpoint filter to the OpenAPI spec." to the agent, which cannot read it yet
    And the human takes back the message "Also add the endpoint filter to the OpenAPI spec."
    When that tool call ends
    Then its agent has read no message
    And no message waits to be read

  Scenario: One that the agent has read cannot be taken back
    Given the human wrote "Cap a single replay at 500 deliveries." to the agent, which read it
    When the human takes back the message "Cap a single replay at 500 deliveries."
    Then the request is refused with status 409 and the code "already_delivered"

  Scenario: One that never was cannot be taken back
    When the human takes back a message that they never wrote
    Then the request is refused with status 404 and the code "not_found"
