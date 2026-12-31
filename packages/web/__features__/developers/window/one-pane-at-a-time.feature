Feature: In a narrow window the page of a piece of work shows one pane at a time

  In a wide window the session of the agent stands on the left, and beside it one of four tabs: Handoff,
  Attachments, Details or History. In a window that is less than 960 wide there is no room for both. The session
  is then a tab too, the first of them, and the one that is open has the whole width.

  Rule: Under 960 wide the session is a tab like the others

    Scenario Outline: In a window <wide> wide it is the first of the tabs, and only the open one is to be seen
      Given a window that is <wide> wide and 800 high
      And work whose agent is on the step "Implement"
      When the human opens the page of the work
      Then the page of the work has these tabs, from the left:
        | Session     |
        | Handoff     |
        | Attachments |
        | Details     |
        | History     |
      And the tab "Session" is open
      And the session is to be seen, and nothing of the other tabs
      When the human picks the tab "Details"
      Then the open tab is to be seen, and nothing of the session
      When the human picks the tab "Session"
      Then the session is to be seen, and nothing of the other tabs

      Examples:
        | wide |
        | 959  |
        | 390  |

    Scenario Outline: From 960 wide on both stand side by side, as they always did: in a window <wide> wide
      Given a window that is <wide> wide and <high> high
      And work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the page of the work has these tabs, from the left:
        | Handoff     |
        | Attachments |
        | Details     |
        | History     |
      And the session is in view, and the open tab to the right of it

      Examples:
        | wide | high |
        | 960  | 600  |
        | 960  | 480  |
        | 1920 | 1000 |

  Rule: It opens at the tab that the human needs

    Scenario Outline: <how it stands> it opens at "Handoff"
      Given a window that is 800 wide and 800 high
      And <work>
      When the human opens the page of the work
      Then the tab "Handoff" is open
      And the open tab is to be seen, and nothing of the session

      Examples:
        | how it stands                     | work                                           |
        | At a gate                         | work that waits at the gate "Approve the plan" |
        | At a step that is the human's own | work that waits at the gate "Merge"            |

    Scenario Outline: <how it stands> it opens at "Session"
      Given a window that is 800 wide and 800 high
      And <work>
      When the human opens the page of the work
      Then the tab "Session" is open
      And the session is to be seen, and nothing of the other tabs

      Examples:
        | how it stands             | work                                                                        |
        | While the agent works     | work whose agent is on the step "Implement"                                 |
        | While the agent is paused | work "Bump Node to 22" whose agent is paused                                |
        | Once the agent failed     | work "Bump Node to 22" whose agent failed with "API error 529: overloaded." |
        | Once the work is done     | work "Bump Node to 22" that was finished                                    |

    Scenario: A question of the agent's is in view at once
      Given a window that is 390 wide and 800 high
      And work whose agent is on the step "Implement"
      And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
      When the human opens the page of the work
      Then the tab "Session" is open
      And the card is in view

    Scenario: "Message the agent" on a row leads to the box to write in
      Given a window that is 390 wide and 800 high
      And an agent at work on "Rate-limit the events API"
      And the human is on the board
      When the human presses "Message the agent" on the row "Rate-limit the events API"
      Then the page of the work is open
      And the box to write to the agent is wholly in view

    Scenario: It turns to "Handoff" as soon as the agent hands over
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Write the plan"
      And the human is on the page of the work
      And the tab "Session" is open
      When its agent hands over "Plan written"
      Then the tab "Handoff" is open
      And the open tab is to be seen, and nothing of the session

    Scenario: It stays with the session while the human writes to the agent
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Write the plan"
      And the human is on the page of the work
      And the human types "Keep it per API key." in the box
      When its agent hands over "Plan written"
      Then the head of the page says "Your turn"
      And the tab "Session" is open
      And the box to write to the agent has "Keep it per API key." in it
      And the cursor is in the box to write to the agent

    Scenario: It stays with "Handoff" once the human has decided, and says what became of that
      Given a window that is 800 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the page of the work has these tabs, from the left:
        | Session     |
        | Handoff     |
        | Attachments |
        | Details     |
        | History     |
      When the human presses "Approve" under the handoff
      Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
      And the tab "Handoff" is open

  Rule: What leads to a pane opens it

    Scenario: A finished step of the timeline leads to where it began in the session
      Given a window that is 390 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the tab "Handoff" is open
      When the human presses the step "Write the plan" of the timeline
      Then the tab "Session" is open
      And the session shows where "Plan · Write the plan" began

    Scenario: The card of a handoff in the session leads to the handoff
      Given a window that is 390 wide and 800 high
      And work whose agent is on the step "Write the plan"
      And its agent handed over "Plan: a bucket per API key"
      And the human opens the tab "Session" of the work
      And the tab "Session" is open
      When the human presses "Open" on the card of the handoff "Plan: a bucket per API key"
      Then the tab "Handoff" is open
      And the open tab is to be seen, and nothing of the session

    Scenario: The tab "Session" is in the address, and opens again when the page is loaded again
      Given a window that is 800 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human picked the tab "Session"
      When the human loads the page again
      Then the tab "Session" is open
      And that tab is named in the address of the page

  Rule: It can be done from the keyboard

    Scenario: The arrows go from the session to the tab beside it, and back
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Implement"
      And the human is on the page of the work
      When the human presses the arrow to the right on the tab "Session"
      Then the tab "Handoff" is open
      And the tab "Handoff" is in focus
      When the human presses the arrow to the left on the tab "Handoff"
      Then the tab "Session" is open
      And the tab "Session" is in focus

    Scenario: They come round: the last tab is to the left of the session
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Implement"
      And the human is on the page of the work
      When the human presses the arrow to the left on the tab "Session"
      Then the tab "History" is open
      And the tab "History" is in focus

    Scenario Outline: The key <key> still picks "<tab>", as in a wide window
      Given a window that is 800 wide and 800 high
      And work whose agent is on the step "Implement"
      And the human is on the page of the work
      And the tab "Session" is open
      When the human presses the key "<key>"
      Then the tab "<tab>" is open

      Examples:
        | key | tab     |
        | 1   | Handoff |
        | 4   | History |
