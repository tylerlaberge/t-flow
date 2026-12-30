Feature: New work goes to one repository, and is made in that alone

  Here T-Flow runs in quietloop/switchyard, which is the repository "switchyard" of the board.

  Scenario: Its branch and its worktree are made there, from what is there
    Given quietloop/ledger is on the board too
    When the human adds the work "Round half to even in the trial balance" in "ledger", and names no flow
    Then the work is of the repository "ledger"
    And its worktree is the only one of quietloop/ledger, with the README of quietloop/ledger in it
    And its branch is one of quietloop/ledger
    And quietloop/switchyard still has just the branch "main"

  Scenario: With one repository on the board, work that names none goes there
    When the human adds the work "Write a greeting", and names no flow
    Then the work is of the repository "switchyard"

  Scenario: With several, work that names none is refused, with those that there are
    Given quietloop/ledger is on the board too
    When the human adds the work "Write a greeting", and names no flow
    Then the request is refused with status 400 and the code "repository_needed"
    And the refusal says "Say which repository this is for: switchyard, ledger."
    And there is no work on the board

  Scenario: Work for one that is not on the board is refused
    Given quietloop/ledger is on the board too
    When the human adds the work "Write a greeting" in "nowhere", and names no flow
    Then the request is refused with status 404 and the code "unknown_repository"
    And there is no work on the board
