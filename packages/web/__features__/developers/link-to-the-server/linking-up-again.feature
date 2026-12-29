Feature: Once T-Flow is back, the app links up with it again

  Scenario: It does so by itself, and everything can be done again
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And T-Flow stopped
    And the app has the banner "Link lost"
    When T-Flow is started again
    Then the app has no banner "Link lost"
    And the status bar says of the link "LINKED", and the address of T-Flow
    And the button "Approve" under the handoff is on
    And the human can write in the box to the agent
    And the button "Add work" of the top bar is on

  Rule: The human need not wait for the next try

    The app tries again every second or two. In these scenarios its clock stands still, so that it never
    does.

    Scenario: "Retry now" links up at once
      Given work that waits at the gate "Approve the plan"
      And the human is on the board, in an app whose clock stands still
      And T-Flow stopped
      And the app has the banner "Link lost"
      And T-Flow was started again
      And the app still has the banner "Link lost"
      When the human presses "Retry now" in the banner "Link lost"
      Then the app has no banner "Link lost"
      And the status bar says of the link "LINKED", and the address of T-Flow

    Scenario: The app then shows what has happened meanwhile
      Given an agent at work on "Rate-limit the events API"
      And the human is on the page of the work, in an app whose clock stands still
      And the top bar counts "1/4" agents
      And T-Flow stopped
      And the app has the banner "Link lost"
      And T-Flow was started again
      And its agent said "The limiter is a token bucket."
      And its agent handed over "Plan: a bucket per API key"
      When the human presses "Retry now" in the banner "Link lost"
      Then the session shows that the agent said "The limiter is a token bucket."
      And the head of the page says "Your turn"
      And the title of the handoff is "Plan: a bucket per API key"
      And the top bar counts "0/4" agents
