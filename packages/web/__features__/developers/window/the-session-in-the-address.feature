Feature: In a wide window an address that names the session changes nothing

  Under 960 wide the session is a tab, and the address names the tab that was picked. In a wider window it stands
  beside the tabs, so there is nothing to pick, and it takes the place of none of them when the window is
  narrow again.

  Rule: The note that the human is writing stays in view

    Scenario: The session was picked before the window was made wider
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

    Scenario: The page was opened at that address
      Given a window that is 1280 wide and 800 high
      And work that waits at the gate "Approve the plan"
      And the human opened the tab "Session" of the work
      And the session is in view, and the open tab to the right of it
      And the human wrote the note "Good. Keep it per API key."
      When the human makes the window 600 wide
      Then the tab "Handoff" is open
      And the note still says "Good. Keep it per API key."
      And the cursor is in the note

  Scenario: The tab that was open before the session is the one that stays
    Given a window that is 600 wide and 800 high
    And work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And the human picked the tab "History"
    And the human picked the tab "Session"
    And the human made the window 1280 wide
    And the tab "History" is open
    When the human makes the window 600 wide
    Then the tab "History" is open
