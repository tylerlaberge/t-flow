Feature: Under the session is a box to write to the agent

  Enter sends what is in it.

  Rule: An agent at work reads the message as soon as it can

    Background:
      Given work whose agent is on the step "Implement"
      And the human is on the page of the work

    Scenario: The box says that the agent is at work, and that a message will queue
      Then the box is called "Message the agent", and says "Message the agent. It is working, so your message will queue."
      And the session has the button "Queue"

    Scenario: Between two tool calls the message is in the session at once
      When the human sends "Cap a single replay at 500 deliveries." from the box
      Then the session shows "Cap a single replay at 500 deliveries." as the human's message
      And its agent has read these messages of the human:
        | Cap a single replay at 500 deliveries. |

    Scenario: While a tool call runs the message is shown as queued, with when the agent reads it
      Given its agent started the tool call "Bash pnpm vitest run"
      When the human sends "Also add the endpoint filter." from the box
      Then one message is shown as queued: "Also add the endpoint filter.", which "goes in after this tool call"

    Scenario: A queued message moves into the session when the agent reads it
      Given its agent started the tool call "Bash pnpm vitest run"
      And the human sent "Also add the endpoint filter." from the box
      And one message is shown as queued: "Also add the endpoint filter.", which "goes in after this tool call"
      When that tool call ends with the result "exit 0"
      Then no message is shown as queued
      And the session shows "Also add the endpoint filter." as the human's message

    Scenario: The human can take a queued message back, and the agent never reads it
      Given its agent started the tool call "Bash pnpm vitest run"
      And the human sent "Also add the endpoint filter." from the box
      And the human took back the queued message "Also add the endpoint filter."
      When that tool call ends with the result "exit 0"
      Then the line of the tool call "Bash pnpm vitest run" ends with "exit 0"
      And no message is shown as queued
      And its agent has read no message

    Scenario: Shift and Enter begin a new line, and send nothing
      Given the human types "First line" in the box
      When the human presses Shift and Enter in the box
      And the human types "second line" in the box
      Then the box has the line "First line", and under it "second line"
      And its agent has read no message

    Scenario: A file can go with the message, and is a file of the work from then on
      Given the human picks the file "degraded-badge-sketch.png" to send
      When the human sends "The badge should look like this." from the box
      Then the session shows "The badge should look like this." as the human's message, with the file "degraded-badge-sketch.png"
      And the work has the one file "degraded-badge-sketch.png", which the human added

  Scenario: At a gate the box is there to ask, and the agent reads the question at once
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And the session shows "The agent is idle until you decide."
    And the session has the button "Send"
    When the human sends "Why Redis and not an in-memory bucket?" from the box
    Then the session shows "Why Redis and not an in-memory bucket?" as the human's message
    And its agent has read these messages of the human:
      | Why Redis and not an in-memory bucket? |

  Scenario: Work that is done has no box, since there is no agent left to write to
    Given work whose agent is on the step "Write the plan"
    And the rest of the work was done
    When the human opens the page of the work
    Then there is no box to write to the agent
