Feature: The human pauses an agent from its row on the board

  Rule: Each agent at work has its button on its row

    Scenario: The button shows without pointing at the row
      Given an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      When the human opens the board
      And points at the top bar
      Then the row "Rate-limit the events API per API key" shows the button "Pause the agent"
      And the row "CSV export for the delivery log" shows the button "Pause the agent"

    Scenario: It pauses that agent, and no other
      Given an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      And the human is on the board
      When the human presses "Pause the agent" on the row "Rate-limit the events API per API key"
      Then the row "Rate-limit the events API per API key" says "Paused"
      And the row "Rate-limit the events API per API key" has the button "Resume"
      And the row "CSV export for the delivery log" says "Agent"

    Scenario: No row has it whose agent is not at work
      Given work "Rate-limit the events API per API key" that waits at the gate "Approve the plan"
      And work "CSV export for the delivery log" whose agent failed with "API error 529: overloaded."
      When the human opens the board
      Then the row "Rate-limit the events API per API key" has the link "Review"
      And the row "Rate-limit the events API per API key" has no button "Pause the agent"
      And the row "CSV export for the delivery log" has the button "Retry"
      And the row "CSV export for the delivery log" has no button "Pause the agent"

  Rule: An agent that asks can be paused too

    Scenario: The button stands beside Answer
      Given an agent at work on "CSV export for the delivery log"
      And that agent asks "Which delimiter?", to be answered with "Comma" or "Tab"
      When the human opens the board
      Then the row "CSV export for the delivery log" has the link "Answer"
      And the row "CSV export for the delivery log" shows the button "Pause the agent"

    Scenario: Once paused, its work waits for the human no longer
      Given an agent at work on "CSV export for the delivery log"
      And that agent asks "Which delimiter?", to be answered with "Comma" or "Tab"
      And the human is on the board
      When the human presses "Pause the agent" on the row "CSV export for the delivery log"
      Then "In flight" has the row "CSV export for the delivery log", which says "Paused"

  Rule: Work in the queue can be held back

    Background:
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API per API key"
      And work "CSV export for the delivery log" that waits in the queue

    Scenario: The button stands beside Start now
      When the human opens the board
      Then the row "CSV export for the delivery log" has the button "Start now"
      And the row "CSV export for the delivery log" has the button "Pause the work"

    Scenario: Once pressed, the work is paused
      Given the human is on the board
      When the human presses "Pause the work" on the row "CSV export for the delivery log"
      Then the row "CSV export for the delivery log" says "Paused"
