Feature: A queued message says when it goes in, and follows what the agent does

  An agent reads what the human wrote between two tool calls. So the message goes in after the call that runs,
  or, where none does, when the agent next reads.

  Background:
    Given a session in which the tool call "Bash pnpm vitest run" runs
    And the human's message "Also update the OpenAPI spec." is queued in that session
    And the app has that session open

  Scenario: While the tool call runs, the message goes in after it
    Then the queued message says that it "goes in after this tool call"

  Scenario: Once the call has ended, it goes in when the agent next reads
    When the app hears that the tool call has ended
    Then the queued message says that it "goes in when the agent next reads"

  Scenario: A call of a subagent in the background is nothing that it waits for
    Given the app hears that the tool call has ended
    When the app hears that a subagent in the background started the tool call "Bash pnpm lint"
    Then the queued message says that it "goes in when the agent next reads"

  Scenario: The call that runs still counts when a subagent starts one of its own, and that one ends
    Given the app hears that a subagent in the background started the tool call "Bash pnpm lint"
    When the app hears that the call of the subagent has ended
    Then the queued message says that it "goes in after this tool call"
