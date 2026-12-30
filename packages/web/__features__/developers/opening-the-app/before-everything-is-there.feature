Feature: The app says nothing that it does not know yet

  As it opens, the app asks T-Flow for several things at once, and their answers come in any order: the work,
  the flows, the repositories, and the project, which is what T-Flow says of itself. Until an answer is there,
  what needs it is off, and nothing is said of it. In these scenarios one answer comes later than the others.

  Rule: Before the work is there

    Scenario: It is not said that nothing waits
      Given work that waits at the gate "Approve the plan"
      And T-Flow has not answered yet about the work
      When the human opens the board
      Then the button "Add work" of the top bar is on
      And there is no pill in the top bar

    Scenario: The human is told as soon as it is
      Given work that waits at the gate "Approve the plan"
      And T-Flow has not answered yet about the work
      And the human is on the board
      When T-Flow answers about the work
      Then the pill in the top bar says "1 needs you"

  Rule: Before the flows are there

    Background:
      Given T-Flow has not answered yet about the flows
      And the human is on the Flows view

    Scenario: It is not said how many there are
      Then the Flows view does not say of the flows file how many flows it has

    Scenario: No work can be started, since it would follow no flow
      When the human opens the Add work form there
      And the human describes the work as "CSV export"
      Then "Start work" is off

    Scenario: Both change as soon as they are
      Given the human opened the Add work form there
      And the human described the work as "CSV export"
      When T-Flow answers about the flows
      Then "Start work" is on
      And the Flows view says "3 flows" of the flows file

  Rule: Before the project is there

    Background:
      Given T-Flow has not answered yet about the project
      And the human is on the Flows view
      And the human lets the page use the clipboard

    Scenario: The path of the flows file cannot be copied
      Then the Flows view has these flows, in this order:
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |
      And the button "Copy path" on the Flows view is off

    Scenario: It can as soon as the project is
      When T-Flow answers about the project
      And the human presses "Copy path" on the Flows view
      Then the clipboard has the path of the flows file on the disk

  Rule: Before the repositories are there

    Background:
      Given quietloop/ledger is on the board too
      And T-Flow has not answered yet about the repositories
      And the human has the board open, with T-Flow opened in "ledger"

    Scenario: No work can be started, since it is not known where it would go
      When the human opens the Add work form there
      And the human describes the work as "Round half to even"
      Then "Start work" is off

    Scenario: As soon as they are, work goes to the one that T-Flow was opened in
      Given the human opened the Add work form there
      And the human described the work as "Round half to even"
      And T-Flow answered about the repositories
      When the human starts the work
      Then there is one piece of work in all, and it is in "quietloop/ledger"

    Scenario: The project of that one is asked for meanwhile, so that it does not wait for them too
      Then the app has asked once for the project of "ledger", and for no other

    Scenario: It is not asked for again when they come
      When T-Flow answers about the repositories
      Then the top bar names the repository "quietloop/ledger"
      And the app has asked once for the project of "ledger", and for no other
