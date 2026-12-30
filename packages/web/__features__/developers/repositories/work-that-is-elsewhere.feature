Feature: Wherever T-Flow is opened, the app says which repository a piece of work is in

  T-Flow was started in quietloop/switchyard, in the folder "switchyard". Another repository of the human's is
  quietloop/ledger, in the folder "ledger".

  Rule: What waits on the human is counted over all repositories

    Scenario: The list of what waits names the repository of what is elsewhere, and of nothing else
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And work "Round half to even in the trial balance" in quietloop/ledger that waits at the gate "Approve the plan"
      And the human has the board open, with T-Flow opened in "switchyard"
      And the pill in the top bar says "2 need you"
      When the human presses the pill in the top bar
      Then the list of what waits says of "Round half to even in the trial balance" that it is in "quietloop/ledger"
      And the list of what waits names no repository for "Rate-limit the events API"

  Rule: The details of a piece of work say where its repository is

    Scenario Outline: Work in <folder>, with T-Flow opened in <opened in>
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And the human has the board open, with T-Flow opened in "<opened in>"
      When the human opens the details of "<title>"
      Then the details say that its repository is "<name>", in the folder "<folder>"

      Examples:
        | title                                   | opened in  | name                 | folder     |
        | Rate-limit the events API               | switchyard | quietloop/switchyard | switchyard |
        | Round half to even in the trial balance | switchyard | quietloop/ledger     | ledger     |
        | Round half to even in the trial balance | ledger     | quietloop/ledger     | ledger     |
