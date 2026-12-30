Feature: The human sees the branch that new work will get, and may name it

  Background:
    Given the default flow takes a link
    And the human is in the Add work form

  Scenario: The branch is shown before the work starts, named for the issue
    When the human gives the link "https://github.com/quietloop/switchyard/issues/412"
    Then the box for the branch says "tf/412"
    And the form contains the words "from main, in a worktree of its own"

  Scenario: The human can give it another name
    Given the human gave the link "https://github.com/quietloop/switchyard/issues/412"
    And the human named the branch "feature/rate-limit"
    When the human starts the work
    Then the work "#412" is on the board, on the branch "feature/rate-limit"

  Scenario: A name that is taken is refused, and the form stays open
    Given there is a branch "feature/rate-limit" already
    And the human gave the link "https://github.com/quietloop/switchyard/issues/412"
    And the human named the branch "feature/rate-limit"
    When the human starts the work
    Then the form contains the words "A branch named feature/rate-limit exists already."
    And the Add work form is open
    And there is no work on the board
