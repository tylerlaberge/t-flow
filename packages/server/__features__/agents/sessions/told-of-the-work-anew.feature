Feature: An agent that begins a new session is told where its work stands

  The new session knows nothing of the work, so T-Flow tells it the work as it stands at that moment.

  Scenario: It is told its step, and where to read the files that the human gave it, but none of its own
    Given work "Rate-limit the events API" that was added with the file "vitest-dlq.log"
    And its agent made the recording "recording.webm" in its worktree
    And its agent attached the file "recording.webm"
    When its agent finds its session gone, and begins a new one
    Then the last thing its agent was told contains each of these:
      | You take over work that was begun in another session |
      | You are working on: Rate-limit the events API        |
      | Your step now: Plan · Write the plan                 |
    And its agent was told where to read "vitest-dlq.log", and the file is there
    And the last thing its agent was told does not contain "recording.webm"

  Scenario: While the work waits at a gate, it is told that, and not to do what the human has to
    Given work that waits at the gate "Approve the plan"
    And the human wrote "Why Redis and not an in-memory bucket?" to the agent, which read it
    When its agent finds its session gone, and begins a new one
    Then the last thing its agent was told contains each of these:
      | The work waits for the human now, at "Plan · Approve the plan" |
    And the last thing its agent was told does not contain "Your step now"
