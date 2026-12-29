Feature: The tab of the browser says what waits on the human, while they look at another

  Rule: Its title says how much waits, and what has waited longest

    Scenario: First how much, then the thing to do, then its work
      Given work "Retry webhook deliveries with backoff" that waits at the gate "Review the tests"
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      When the human opens the board
      Then the tab of the browser is titled "(2) Review the tests · Retry webhook deliveries with backoff — T-Flow"

    Scenario: It says the same on the Flows view
      Given work "Flaky test on CI" whose agent failed with "API error 529: overloaded."
      When the human opens the Flows view
      Then the tab of the browser is titled "(1) Failed · Write the plan · Flaky test on CI — T-Flow"

    Scenario: It changes as soon as something waits
      Given an agent at work on "Rate-limit the events API"
      And the human is on the board
      And the tab of the browser is titled "T-Flow · 1 working"
      When its agent hands over "Plan written"
      Then the tab of the browser is titled "(1) Approve the plan · Rate-limit the events API — T-Flow"

    Scenario: When nothing waits it says how many agents work
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"
      When the human opens the board
      Then the tab of the browser is titled "T-Flow · 2 working"

    Scenario: When there is no work it is the name alone
      When the human opens the board
      Then the page has the heading "The line is clear."
      And the tab of the browser is titled "T-Flow"

  Rule: Its icon has a mark while something waits

    Scenario: The mark is there while the work is at a gate
      Given work that waits at the gate "Approve the plan"
      When the human opens the board
      Then the icon of the tab has a mark

    Scenario: It goes once the human has decided
      Given work that waits at the gate "Approve the plan"
      And the human is on the board
      And the icon of the tab has a mark
      When the work is approved
      Then the icon of the tab has no mark
