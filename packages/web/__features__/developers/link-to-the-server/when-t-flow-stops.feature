Feature: When T-Flow stops, the app says so, and still shows what it knew

  T-Flow is a server, and the app a page that is linked to it. Here the server stops while the page is open.

  Scenario: The app says that the link is lost, and how to bring T-Flow back
    Given work that waits at the gate "Approve the plan"
    And the human is on the board
    And the status bar says of the link "LINKED", and the address of T-Flow
    When T-Flow stops
    Then the banner "Link lost" says each of these:
      | Can't reach the T-Flow server at localhost                                |
      | start it again with t-flow start: every agent picks up where it left off. |
    And the status bar says of the link "LINK LOST", and the address of T-Flow

  Scenario: The board still shows the work as it was
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the human is on the board
    And the row "Rate-limit the events API" says "You"
    When T-Flow stops
    Then the app has the banner "Link lost"
    And "Needs you" has the row "Rate-limit the events API", which says "You"
    And the row "Rate-limit the events API" contains the words "Approve the plan"

  Scenario: Nothing can be done until T-Flow is back
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And the button "Approve" under the handoff is on
    When T-Flow stops
    Then the app has the banner "Link lost"
    And the button "Approve" under the handoff is off
    And the button "Request changes" under the handoff is off
    And the human cannot write in the box to the agent
    And the button "Add work" of the top bar is off
