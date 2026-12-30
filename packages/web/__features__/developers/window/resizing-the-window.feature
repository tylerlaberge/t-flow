Feature: The human makes the window narrower or wider, and loses nothing by it

  Under 960 wide the page of a piece of work shows the session or one of the tabs beside it, and not both.

  Rule: What the human is writing stays in view, with the cursor in it

    Scenario: A message to the agent, though a gate is open
      Given a window that is 1280 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human types "Keep it per API key." in the box
      When the human makes the window 600 wide
      Then the tab "Session" is open
      And the box to write to the agent has "Keep it per API key." in it
      And the box to write to the agent is wholly in view
      And the cursor is in the box to write to the agent
      When the human makes the window 1280 wide
      Then the session is in view, and the open tab to the right of it
      And the box to write to the agent has "Keep it per API key." in it
      And the cursor is in the box to write to the agent

    Scenario: A note at a gate
      Given a window that is 1280 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human wrote the note "Good. Keep it per API key."
      When the human makes the window 600 wide
      Then the tab "Handoff" is open
      And the open tab is to be seen, and nothing of the session
      And the note still says "Good. Keep it per API key."
      And the cursor is in the note

    Scenario: A message that takes more lines in a narrower window is still all to be seen
      Given a window that is 1920 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human types "Keep it per API key, and count what is over the limit, so that the customer sees how much is left in every answer." in the box
      When the human makes the window 390 wide
      Then the box to write to the agent shows all that is in it

  Rule: The tab that is open stays open

    Scenario: The one that stood beside the session
      Given a window that is 1280 wide and 800 high
      And work whose agent is on the step "Implement"
      And the human is on the page of the work
      And the human picked the tab "History"
      When the human makes the window 600 wide
      Then the tab "History" is open
      And the open tab is to be seen, and nothing of the session
      When the human makes the window 1280 wide
      Then the tab "History" is open
      And the session is in view, and the open tab to the right of it

    Scenario: Beside the session, once there is room again, is the tab that was open before it
      Given a window that is 600 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human picked the tab "Details"
      And the human picked the tab "Session"
      When the human makes the window 1280 wide
      Then the session is in view, and the open tab to the right of it
      And the tab "Details" is open

  Rule: The human is where they were in the session

    Background:
      Given a window that is 1440 wide and 900 high
      And work whose agent is on the step "Implement"
      And its agent said 40 long paragraphs, from "Paragraph 1 of 40." to "Paragraph 40 of 40."
      And the human is on the page of the work

    Scenario Outline: Reading further up, in a window that becomes <wide> wide and <high> high, and what it was again
      Given the human scrolls up until "Paragraph 12 of 40." is at the top of the session
      When the human makes the window <wide> wide and <high> high
      Then "Paragraph 12 of 40." is at the top of the session
      When the human makes the window 1440 wide and 900 high
      Then "Paragraph 12 of 40." is at the top of the session

      Examples:
        | wide | high |
        | 960  | 900  |
        | 390  | 800  |
        | 390  | 480  |

    Scenario Outline: At the newest line, which it goes on to follow in a window <wide> wide and <high> high
      Given its agent said "The guard is in place."
      And "The guard is in place." is in view at the end of the session
      When the human makes the window <wide> wide and <high> high
      Then "The guard is in place." is in view at the end of the session
      When its agent says "And one more line."
      Then "And one more line." is in view at the end of the session

      Examples:
        | wide | high |
        | 960  | 900  |
        | 390  | 800  |
        | 390  | 480  |

    Scenario: Another tab was open meanwhile
      Given the human makes the window 600 wide
      And the human picked the tab "Session"
      And the human scrolls up until "Paragraph 12 of 40." is at the top of the session
      And the human picked the tab "Details"
      When the human picks the tab "Session"
      Then "Paragraph 12 of 40." is at the top of the session

    Scenario: The agent went on while another tab was open
      Given the human makes the window 600 wide
      And the human picked the tab "Details"
      And its agent said "And one more line."
      When the human picks the tab "Session"
      Then "And one more line." is in view at the end of the session
