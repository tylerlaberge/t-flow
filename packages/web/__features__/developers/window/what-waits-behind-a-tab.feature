Feature: In a narrow window no pane comes forward over what the human is looking at or writing

  Under 960 wide the session is one of the tabs of a piece of work, and only the open one is to be seen. What
  happens in the others is said by their tabs.

  Rule: A message that was not sent keeps the session open, and brings it forward over no other tab

    Scenario: The agent hands over while the human looks at another tab
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Write the plan"
      And the human is on the page of the work
      And the human types "Keep it per API key." in the box
      And the human picked the tab "Details"
      When its agent hands over "Plan written"
      Then the head of the page says "Your turn"
      And the tab "Details" is open
      And the open tab is to be seen, and nothing of the session

    Scenario: It is sent after the agent handed over
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Write the plan"
      And the human is on the page of the work
      And the human types "Keep it per API key." in the box
      And its agent handed over "Plan written"
      When the human sends "Keep it per API key." from the box
      Then the session shows "Keep it per API key." as the human's message
      And the tab "Session" is open

  Rule: The tab where something waits on the human stands out

    Scenario: The agent asks while the human looks at another tab
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Implement"
      And the human is on the page of the work
      And the human picked the tab "Details"
      When that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
      Then the head of the page says "Your turn"
      And the tab "Details" is open
      And of the tabs only "Session" is in the amber of what waits on the human
      When the human picks the tab "Session"
      Then the card is in view

  Rule: What the human can do with a message that waits is in reach

    Scenario Outline: Beside a tab that takes much of the width, or alone: in a window <wide> wide
      Given a window that is <wide> wide and 800 high
      And work whose agent is on the step "Implement"
      And the human is on the page of the work
      And its agent started the tool call "Bash pnpm vitest run"
      And the human sent "Run only the replay tests, and tell me which of them are slow." from the box
      And <the tab>
      Then beside the queued message these buttons are wholly in view:
        | Stop and send now      |
        | Take this message back |

      Examples:
        | wide | the tab                            |
        | 960  | the human picked the tab "Handoff" |
        | 390  | the tab "Session" is open          |
