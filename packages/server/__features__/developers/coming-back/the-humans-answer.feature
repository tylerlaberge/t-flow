Feature: The human's answer makes a new copy the repository that they had, and nothing before it does

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in.
  The remote of each repository is git@github.com:quietloop/switchyard.git, unless it says otherwise.

  Scenario: The new copy gets all that the old one had
    Given a repository in "switchyard" that the human trusts
    And work "Bump Node" of the repository in "switchyard", with a worktree of its own
    And work "Write docs" of the repository in "switchyard", with a worktree of its own
    And the folder "switchyard" was deleted
    And T-Flow looked again how each repository stands
    And a new repository in "new"
    And T-Flow was opened in "new"
    Then the board has these repositories, in this order:
      | id         | folder     | how it stands |
      | switchyard | switchyard | not there     |
      | new        | new        | not trusted   |
    And this work is of "switchyard", and none is of "new":
      | Bump Node  |
      | Write docs |
    And T-Flow has left no mark in the repository in "new"
    When the human says that the repository in "new" is "switchyard" of the board
    Then the board has these repositories, in this order:
      | id         | folder | how it stands |
      | switchyard | new    | ready         |
    And this work is of "switchyard", and none is of "new":
      | Bump Node  |
      | Write docs |
    And the last thing that a server is to do is to take up the work of "switchyard"

  Rule: The answer holds only while all is as it was when T-Flow asked

    Scenario: It is not believed of another repository that has come to the place of the new copy
      Given a repository in "switchyard" that the human trusts
      And the folder "switchyard" was deleted
      And T-Flow looked again how each repository stands
      And a new repository in "new"
      And T-Flow was opened in "new"
      And the folder "new" was deleted
      And a new repository in "new", with the remote "git@github.com:somebody/else.git"
      When the human says that the repository in "new" is "switchyard" of the board
      Then T-Flow refuses that, and says 'T-Flow does not take this repository for "switchyard". Trust it as one of its own, or not at all.'
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | not there     |
        | new        | new        | not trusted   |
      And T-Flow has left no mark in the repository in "new"

    Scenario: It is not believed once the old copy is at its place again, and T-Flow asks something else then
      Given a repository in "switchyard" that the human trusts
      And the folder "switchyard" was moved to "unplugged"
      And a new repository in "new"
      And T-Flow was opened in "new"
      And T-Flow looked again how each repository stands
      Then the repository in "new" may be "switchyard" of the board
      Given the folder "unplugged" was moved to "switchyard"
      When the human says that the repository in "new" is "switchyard" of the board
      Then T-Flow refuses that, and says "This is not as it was when T-Flow asked. Look at the question once more."
      And T-Flow has left no mark in the repository in "new"
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |
        | new        | new        | not trusted   |
      And the repository in "new" may be none of the board

  Rule: There is one copy of a repository

    Scenario: The old copy is a stranger, should it turn up again
      Given a repository in "switchyard" that the human trusts
      And the folder "switchyard" was moved to "unplugged"
      And a new repository in "new"
      And T-Flow was opened in "new"
      And T-Flow looked again how each repository stands
      And the human said that the repository in "new" is "switchyard" of the board
      And the folder "unplugged" was moved to "switchyard"
      When T-Flow is opened in "switchyard"
      Then the board has these repositories, in this order:
        | id           | folder     | how it stands |
        | switchyard   | new        | ready         |
        | switchyard-2 | switchyard | not trusted   |
      And the repository in "switchyard" may be none of the board
