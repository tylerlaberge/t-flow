Feature: The human pauses every agent at once, and resumes them

  Two buttons in the top bar, "Pause all" and "Resume all", each there while it has something to do.

  Rule: "Pause all" pauses every agent in one press

    Scenario: Those at work and those that ask are paused, and "Resume all" takes its place
      Given an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      And that agent asks "Which delimiter?", to be answered with "Comma" or "Tab"
      And the human is on the board
      When the human presses "Pause all"
      Then "In flight" has the row "Rate-limit the events API per API key", which says "Paused"
      And "In flight" has the row "CSV export for the delivery log", which says "Paused"
      And the top bar counts "0/4" agents
      And the top bar has no button "Pause all"
      And the top bar has the button "Resume all"

    Scenario: It says before it is pressed what it will do, to those that ask as well
      Given an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      And that agent asks "Which delimiter?", to be answered with "Comma" or "Tab"
      When the human opens the board
      Then the button "Pause all" is described as "Pauses 2 pieces of work: their agents stop where they are, and go on when you resume them."

    Scenario: It is not there while no agent has anything to do
      Given work "Rate-limit the events API per API key" that waits at the gate "Approve the plan"
      When the human opens the board
      Then the pill in the top bar says "1 needs you"
      And the top bar has no button "Pause all"
      And the top bar has no button "Resume all"

  Rule: It is there on every view

    Scenario: On the Flows view
      Given an agent at work on "Rate-limit the events API per API key"
      When the human opens the Flows view
      Then the top bar has the button "Pause all"

    Scenario: On the page of a piece of work, where it pauses that work too
      Given an agent at work on "Rate-limit the events API per API key"
      And the human is on the page of "Rate-limit the events API per API key"
      When the human presses "Pause all"
      Then the top bar has the button "Resume all"
      And on the board, the row "Rate-limit the events API per API key" says "Paused"

  Rule: "Resume all" sets every paused agent going again

    Scenario: Every agent goes on, and "Pause all" is back
      Given an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      And all agents are paused
      And the human is on the board
      When the human presses "Resume all"
      Then the row "Rate-limit the events API per API key" says "Agent"
      And the row "CSV export for the delivery log" says "Agent"
      And the top bar has no button "Resume all"
      And the top bar has the button "Pause all"

    Scenario: Both buttons are there while some agents are paused and some are not
      Given an agent at work on "Rate-limit the events API per API key"
      And that agent is paused
      And an agent at work on "CSV export for the delivery log"
      When the human opens the board
      Then the top bar has the button "Pause all"
      And the top bar has the button "Resume all"

    Scenario Outline: Both fit in the top bar of a window that is <wide> wide
      Given a window that is <wide> wide and 800 high
      And an agent at work on "Rate-limit the events API per API key"
      And that agent is paused
      And an agent at work on "CSV export for the delivery log"
      And work "Bump Node to 22" that waits at the gate "Approve the plan"
      When the human opens the board
      Then each of these buttons is wholly in view:
        | Pause all  |
        | Resume all |
        | Add work   |
      And the page does not scroll sideways

      Examples:
        | wide |
        | 1000 |
        | 390  |
