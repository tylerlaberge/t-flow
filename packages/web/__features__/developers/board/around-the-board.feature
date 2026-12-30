Feature: Around the board are the top bar and the status bar

  Both are there on every view.

  Scenario: The top bar names T-Flow with its version, the repository, and the two views
    When the human opens the board
    Then the top bar has the name "T-FLOW", with the version "1000"
    And the top bar names the repository "quietloop/switchyard"
    And the top bar has the link "Flows"
    And the top bar marks "Board" as the view that is open

  Scenario: The status bar says that the app is linked to T-Flow, and at which address
    When the human opens the board
    Then the status bar says of the link "LINKED", and the address of T-Flow
    And the status bar has the version "T-FLOW 1000"

  Rule: The top bar counts the agents that run, against how many may run at once

    Scenario: While there is room for more
      Given an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      When the human opens the board
      Then the top bar counts "2/4" agents

    Scenario: While there is not, it says how much work waits for an agent
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API per API key"
      And work "Endpoint settings: validate the URL" that waits in the queue
      When the human opens the board
      Then the top bar counts "1/1 +1 queued" agents

  Rule: The status bar says how much of the limits of the Claude plan is used

    Scenario: Of the 5-hour limit, and of the weekly one, with when each resets
      Given Claude said that 28% of the 5-hour limit is used, and 40% of the weekly one
      When the human opens the board
      # {time} stands for how long that still is, such as 2h 59m.
      Then the status bar says of the 5-hour limit "5h 28% resets in {time}"
      And the status bar says of the weekly limit "week 40% resets in {time}"
