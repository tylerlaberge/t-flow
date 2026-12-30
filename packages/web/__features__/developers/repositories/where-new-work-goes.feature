Feature: New work goes to the repository that T-Flow is opened in, unless the human picks another

  T-Flow was started in quietloop/switchyard, in the folder "switchyard". Another repository of the human's is
  quietloop/ledger, in the folder "ledger".

  Rule: The Add work form has the one that T-Flow is opened in, and offers every other

    Background:
      Given quietloop/ledger is on the board too
      And the human is in the Add work form, with T-Flow opened in "ledger"

    Scenario: It has that one, and the others are there to pick
      Then the form has "quietloop/ledger" for the repository
      And the form offers these repositories, in this order:
        | quietloop/switchyard |
        | quietloop/ledger     |

    Scenario: The work goes there
      Given the human described the work as "Round half to even in the trial balance"
      When the human starts the work
      Then the row "Round half to even in the trial balance" names the repository "quietloop/ledger"
      And there is 1 worktree of "ledger"
      And there are 0 worktrees of "switchyard"

    Scenario: The work goes to another that the human picked
      Given the human picked the repository "quietloop/switchyard"
      And the human described the work as "Bump Node to 22"
      When the human starts the work
      Then the row "Bump Node to 22" names the repository "quietloop/switchyard"
      And there is 1 worktree of "switchyard"
      And there are 0 worktrees of "ledger"

  Rule: The form says which branch the work starts from in the repository it goes to

    Scenario: It is the one that is checked out there, and not where T-Flow is opened
      Given the branch "develop" is checked out in "ledger"
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the form contains the words "from main, in a worktree of its own"
      When the human picks the repository "quietloop/ledger"
      Then the form contains the words "from develop, in a worktree of its own"

  Rule: Where T-Flow is opened in none that takes work, nothing starts before the human picks one

    Scenario: T-Flow is opened in no repository: the form asks for one, whatever else is filled in
      Given quietloop/ledger is on the board too
      And the human is in the Add work form
      When the human describes the work as "Round half to even in the trial balance"
      Then the form has "Pick a repository" for the repository
      And "Start work" is off

    Scenario: The work goes to the one that is picked then
      Given quietloop/ledger is on the board too
      And the human is in the Add work form
      And the human described the work as "Round half to even in the trial balance"
      And the human picked the repository "quietloop/ledger"
      And "Start work" is on
      When the human starts the work
      Then the row "Round half to even in the trial balance" names the repository "quietloop/ledger"
      And there is 1 worktree of "ledger"

    Scenario: T-Flow is opened in one that the human does not trust yet: that one is not offered
      Given quietloop/ledger is on the board too, and not trusted yet
      And the human has the board open, with T-Flow opened in "ledger"
      And the human left the question of trust for later
      When the human opens the Add work form there
      And the human describes the work as "Bump Node to 22"
      Then the form offers these repositories, in this order:
        | Pick a repository    |
        | quietloop/switchyard |
      And "Start work" is off
      When the human picks the repository "quietloop/switchyard"
      Then "Start work" is on

  Rule: Only a repository that takes work is offered

    Scenario: One that is gone and one that is not trusted are left out
      Given quietloop/ledger is on the board too
      And the folder of quietloop/ledger was deleted, and T-Flow has seen that
      And these repositories are on the board too:
        | repository       | how it stands |
        | quietloop/theirs | not trusted   |
        | quietloop/mine   | ready         |
      When the human is in the Add work form, with T-Flow opened in "switchyard"
      Then the form offers these repositories, in this order:
        | quietloop/switchyard |
        | quietloop/mine       |

    Scenario: Two of the same name are told apart by what T-Flow calls them
      Given quietloop/switchyard was cloned again to the folder "switchyard-for-reviews", which is on the board too
      When the human is in the Add work form
      Then the form offers these repositories, in this order:
        | Pick a repository                             |
        | quietloop/switchyard · switchyard             |
        | quietloop/switchyard · switchyard-for-reviews |
