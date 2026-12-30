Feature: Before it was opened in any repository, T-Flow says how to begin

  T-Flow can be started anywhere. Every piece of work is done in a repository, so there is nothing to do before
  one is on the board.

  Background:
    Given T-Flow was started in a folder of no repository, before any other, and the human has its board open

  Scenario: The board says that there is no repository, and what puts one there
    Then that board has the heading "No repository yet."
    And that board says "Add one by its folder. Run t-flow start in a git repository, and it is on this board as well."
    And "Add work" is off in its top bar, for the reason "Add a repository first"

  Scenario: It asks for the folder of a repository, beginning in the home of the human
    When the human presses "Add a repository" on that board
    Then the human is asked there for a folder, and "~/" is filled in

  Scenario: Once a repository is added and trusted, it takes work
    Given quietloop/ledger is in a folder that T-Flow was never told of
    When the human adds the folder of quietloop/ledger on that board, and trusts it
    Then nothing is asked on that board any more
    And its Add work form has "quietloop/ledger" for the repository
