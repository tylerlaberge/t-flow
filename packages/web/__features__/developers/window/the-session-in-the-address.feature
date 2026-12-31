Feature: A session that was picked in a narrow window is in front again, but never over what the human turned to

  Under 960 wide the session is a tab, and the address names the tab that was picked. In a wider window it stands
  beside the tabs. When the window is narrow again it is in front as it was, unless the human has since picked
  another tab, or begun to write in one.

  Rule: What was in front is in front again

    Scenario Outline: The session was picked, on the page of work <the work>
      Given a window that is 900 wide and 800 high
      And work <the work>
      And the human is on the page of the work
      And the human picked the tab "Details"
      And the human picked the tab "Session"
      And the human made the window 1000 wide
      And the session is in view, and the open tab to the right of it
      And the tab "Details" is open
      When the human makes the window 900 wide
      Then the tab "Session" is open

      Examples:
        | the work                                  |
        | whose agent is on the step "Implement"    |
        | that waits at the gate "Approve the plan" |

    Scenario: A note that was begun before the human went to the session does not call them back
      Given a window that is 900 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human wrote the note "Good. Keep it per API key."
      And the human picked the tab "Session"
      And the human made the window 1000 wide
      When the human makes the window 900 wide
      Then the tab "Session" is open

  Rule: What the human turned to in the wide window stays in view

    Scenario: Another tab was picked there
      Given a window that is 600 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human picked the tab "Session"
      And the human made the window 1280 wide
      And the human picked the tab "History"
      When the human makes the window 600 wide
      Then the tab "History" is open

    Scenario: Changes are asked for, and no note is written yet
      Given a window that is 600 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human picked the tab "Session"
      And the human made the window 1280 wide
      And the human pressed "Request changes" under the handoff
      When the human makes the window 600 wide
      Then the tab "Handoff" is open
      And the cursor is in the note

    Scenario: A note is written, after the session was picked in the narrow window
      Given a window that is 600 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And the human picked the tab "Session"
      And the human made the window 1280 wide
      And the human wrote the note "Good. Keep it per API key."
      When the human makes the window 600 wide
      Then the tab "Handoff" is open
      And the note still says "Good. Keep it per API key."
      And the cursor is in the note

    Scenario: A note is written, after the page was opened at the address of the session
      Given a window that is 1280 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human opened the tab "Session" of the work
      And the session is in view, and the open tab to the right of it
      And the human wrote the note "Good. Keep it per API key."
      When the human makes the window 600 wide
      Then the tab "Handoff" is open
      And the note still says "Good. Keep it per API key."
      And the cursor is in the note
