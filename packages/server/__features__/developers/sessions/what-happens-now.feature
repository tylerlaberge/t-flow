Feature: One line of a piece of work says what its agent does now

  Scenario: It is the tool call that is running
    Given work whose agent is on the step "Write the plan"
    And its agent said "I will run the tests of the queue."
    When its agent starts the tool call "Bash pnpm vitest run src/dlq"
    Then the work says that this is happening now: "Bash pnpm vitest run src/dlq"

  Scenario: While no tool runs, it is what the agent said last
    Given work whose agent is on the step "Write the plan"
    And its agent made the tool call "Read src/events/events.controller.ts"
    When its agent says "There is no limiter anywhere in the API today."
    Then the work says that this is happening now: "There is no limiter anywhere in the API today."

  Scenario: While the agent waits for a subagent, it is the call that started the subagent
    Given work whose agent is on the step "Write the plan"
    And its agent started the tool call "Agent code-reviewer · Review the diff"
    When the call "Read src/export/csv-stream.ts" is started inside of "Agent code-reviewer · Review the diff"
    Then the work says that this is happening now: "Agent code-reviewer · Review the diff"

  Scenario: What a subagent in the background runs is not what the agent does
    Given work whose agent is on the step "Write the plan"
    And its agent started the subagent "Agent code-reviewer · Review the diff", which goes on in the background
    And its agent said "The review runs. I will write the plan meanwhile."
    When that subagent starts the tool call "Bash pnpm vitest run"
    Then the work says that this is happening now: "The review runs. I will write the plan meanwhile."
