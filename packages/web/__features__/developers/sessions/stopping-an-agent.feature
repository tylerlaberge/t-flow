Feature: The human can stop an agent from its session

  Rule: Interrupting has the agent stop at once, and wait for a message

    Scenario: The call that runs is broken off, and the session says who did it
      Given work whose agent is on the step "Implement"
      And its agent started the tool call "Bash pnpm vitest run"
      And the human is on the page of the work
      When the human presses "Interrupt" in the session
      Then the session has the mark "Interrupted by you · the agent waits for your next message"
      And the line of the tool call "Bash pnpm vitest run" ends with "interrupted"
      And the session has the button "Send"

    Scenario: The Escape key interrupts too
      Given work whose agent is on the step "Implement"
      And the human is on the page of the work
      And the session has the button "Interrupt"
      When the human presses the key "Escape"
      Then the session has the mark "Interrupted by you · the agent waits for your next message"
      And the agent waits for the human

    Scenario: There is nothing to interrupt while the work waits for the human
      Given work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the session has the button "Send"
      And the session has no button "Interrupt"

  Rule: Pausing holds the agent until the human resumes it

    Background:
      Given work whose agent is on the step "Implement"
      And the human is on the page of the work

    Scenario: The human pauses the agent
      When the human presses "Pause" in the session
      Then the session has the mark "Paused by you"
      And the line over the session is "paused"

    Scenario: The human sets it going again
      Given that agent is paused
      When the human presses "Resume" in the session
      Then the session has the mark "Resumed by you"
      And the line over the session is "working · Implement", and for how long
