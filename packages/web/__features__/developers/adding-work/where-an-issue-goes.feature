Feature: Where the work goes from the link of an issue

  The Add work form goes by what T-Flow knows of the repositories on the board. Each is called here by
  its folder. The link is that of issue #12 of quietloop/ledger, which may be on the board more than
  once, under another address, or not there now.

  Rule: It goes to the copy that takes work, and to none by itself where that leaves a choice

    Scenario: With two copies, the human is asked to pick one
      Given these repositories on the board:
        | folder     | repository           | standing |
        | switchyard | quietloop/switchyard | ready    |
        | ledger     | quietloop/ledger     | ready    |
        | ledger-2   | quietloop/ledger     | ready    |
      When the form is given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      Then the work goes nowhere yet
      And the human is told "#12 is in quietloop/ledger, which is on your board more than once. Pick the one you mean."

    Scenario: With two copies, the work stays in the one that T-Flow was opened in
      Given these repositories on the board:
        | folder     | repository           | standing |
        | switchyard | quietloop/switchyard | ready    |
        | ledger     | quietloop/ledger     | ready    |
        | ledger-2   | quietloop/ledger     | ready    |
      When the form is given issue #12 of "quietloop/ledger", with T-Flow opened in "ledger-2"
      Then the work goes to "ledger-2"
      And the human is told nothing about the repository

    Scenario: With one copy gone, the work goes to the other
      Given these repositories on the board:
        | folder     | repository           | standing  |
        | switchyard | quietloop/switchyard | ready     |
        | ledger     | quietloop/ledger     | not-there |
        | ledger-2   | quietloop/ledger     | ready     |
      When the form is given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      Then the work goes to "ledger-2"

  Rule: A repository that comes back while the form is open is looked for again

    Scenario: T-Flow knows it for the repository of the issue only once it is there
      Given these repositories on the board:
        | folder     | repository           | standing  |
        | switchyard | quietloop/switchyard | ready     |
        | ledger     | quietloop/ledger     | not-there |
      And the server finds the repository of the issue nowhere on the board
      And the form was given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      And the human is offered to add a repository in a folder called "ledger"
      When "ledger" is ready again, and the server finds the issue in it
      Then the work goes to "ledger"
      And the human is told nothing about the repository

  Rule: What the human picks counts, and they are told where the issue is

    Scenario: The human picks another repository than that of the issue
      Given these repositories on the board:
        | folder     | repository           | standing |
        | switchyard | quietloop/switchyard | ready    |
        | ledger     | quietloop/ledger     | ready    |
      And the form was given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      When the human picks "switchyard" for the work
      Then the work goes to "switchyard"
      And the human is told "#12 is in quietloop/ledger. The work goes to quietloop/switchyard."
      And the human is offered nothing to put that right

    Scenario: The human picks a repository of the same name, which has another address
      Given these repositories on the board:
        | folder     | repository           | standing |
        | switchyard | quietloop/switchyard | ready    |
        | ledger     | quietloop/ledger     | ready    |
      And the server finds the repository of the issue nowhere on the board
      And the form was given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
      And the human is offered to add a repository in a folder called "ledger"
      When the human picks "ledger" for the work
      Then the work goes to "ledger"
      And the human is told nothing about the repository
