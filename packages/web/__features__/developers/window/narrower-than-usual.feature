Feature: The app fits a window that is narrower than the one it was drawn for

  It was drawn for a window that is 1440 wide. At 1280 everything still has its place, and at about 1000 some
  things give way.

  Rule: At 1280 everything has its place

    Background:
      Given a window that is 1280 wide and 800 high

    Scenario: The board fits, with a flow of seven stages on it
      Given the work "Move signing secrets" on the flow "Hardened change"
      And work "Rate-limit the events API" that waits at the gate "Review the tests"
      When the human opens the board
      Then the board has these sections, from the top:
        | Needs you | 01 |
        | In flight | 01 |
      And the page does not scroll sideways

    Scenario: The session and the handoff stand side by side
      Given work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the session is in view, and the open tab to the right of it
      And the button "Approve" under the handoff is in view
      And the page does not scroll sideways

  Rule: At 1000 the app can still be used

    Background:
      Given a window that is 1000 wide and 800 high

    Scenario: On the board the timeline of a row takes a line of its own
      Given work "Rate-limit the events API" that waits at the gate "Review the tests"
      When the human opens the board
      Then the timeline of the row "Rate-limit the events API" is under the title and the button "Review"
      And all 8 steps of that timeline are in view
      And the button "Review" of the row "Rate-limit the events API" is in view
      And the page does not scroll sideways

    Scenario: The page of a piece of work gives up the list of all work, and the top bar leads back
      Given work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the button "Approve" under the handoff is in view
      And the list of all work is not to be seen
      And the top bar has the link "Board"
      And the pill in the top bar says "1 needs you"
      And the page does not scroll sideways
