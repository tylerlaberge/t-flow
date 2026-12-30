Feature: The address that "t-flow start" opens gives the browser the key, once and for good

  The browser keeps the key, and the address does not: whoever sees it later, or finds it among the pages
  that were visited, learns nothing.

  Scenario: The address with the key shows the board, and keeps no key
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the browser does not have the key
    When the human opens the address with the key
    Then "Needs you" has the row "Rate-limit the events API", which says "You"
    And the address of the page is that of T-Flow, and nothing more

  Scenario: The browser is opened with a pass in place of the key, which does the same
    Given T-Flow opens the browser when it starts
    And work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the browser does not have the key
    When the human comes to the page that T-Flow opened the browser with
    Then "Needs you" has the row "Rate-limit the events API", which says "You"
    And the address of the page is that of T-Flow, and nothing more
    And the key was not in the address that T-Flow opened the browser with

  Rule: The key is needed once

    Background:
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the browser does not have the key
      And the human opened the address with the key

    Scenario: A page that is loaded again shows the board without it
      When the human loads the page again
      Then "Needs you" has the row "Rate-limit the events API", which says "You"

    Scenario: Another address of the app works without it
      When the human opens the page of the work
      Then the button "Approve" under the handoff is on

    Scenario: An open page works again after T-Flow was gone
      Given the human is on the page of the work
      And T-Flow was killed, and started again
      And the app has no banner "Link lost"
      When the human presses "Approve" under the handoff
      Then the work is on the step "Write the tests first", in cycle 1, with its agent working

    Scenario: It is the key for every repository on the board
      Given quietloop/ledger is on the board too
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      When the human opens the board from quietloop/ledger, with no key in the address
      Then the top bar names the repository "quietloop/ledger"
      And the row "Rate-limit the events API" names the repository "quietloop/switchyard"
      And the row "Round half to even in the trial balance" names the repository "quietloop/ledger"
