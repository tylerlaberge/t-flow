Feature: An answer about a new copy is taken whole or not at all, whatever happens at the same moment

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in.
  The remote of each repository is git@github.com:quietloop/switchyard.git.

  Background:
    Given a repository in "switchyard" that the human trusts

  Rule: One answer is taken at a time

    Background:
      Given work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And the folder "switchyard" was deleted
      And T-Flow looked again how each repository stands

    Scenario: Of two copies that are said to be the same repository, one is
      Given a new repository in "one"
      And a new repository in "two"
      And T-Flow was opened in "one"
      And T-Flow was opened in "two"
      When the human says of both "one" and "two" at the same moment that they are "switchyard" of the board
      Then one of the two answers is taken, and the other is refused
      And the board has 2 repositories, one that is ready and then one that is not trusted
      And the human trusts "switchyard" of the board, and no other

    Scenario: The first answer about a copy is the only one, and whoever opens T-Flow there meanwhile gets that repository
      Given a new repository in "new"
      And T-Flow was opened in "new"
      When these come at the same moment, in this order:
        | the human says that "new" is "switchyard" of the board |
        | the human trusts "new" as another repository           |
        | T-Flow is opened in "new"                              |
      And T-Flow looks again how each repository stands
      Then only the second of them is refused
      And the last of them has found "switchyard" of the board
      And the board has these repositories, in this order:
        | id         | folder | how it stands |
        | switchyard | new    | ready         |

  Rule: An answer that cannot be kept changes nothing, and can be given again

    Scenario: The disk is full when a new copy is said to be one of the board
      Given work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And the folder "switchyard" was deleted
      And T-Flow looked again how each repository stands
      And a new repository in "new"
      And T-Flow was opened in "new"
      And the database can keep no trust, and says "the disk is full"
      When the human says that the repository in "new" is "switchyard" of the board
      Then that fails with "the disk is full", and the database is as it was before
      When the database can keep it again
      And T-Flow looks again how each repository stands
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | not there     |
        | new        | new        | not trusted   |
      When the human says that the repository in "new" is "switchyard" of the board
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | switchyard | new    | ready         |

    Scenario: The server is killed when a repository is trusted at the place that it was moved to
      Given the folder "switchyard" was moved to "moved"
      And T-Flow was opened in "moved"
      And the database can keep no trust, and says "killed"
      When the human trusts the repository in "moved"
      Then that fails with "killed", and the database is as it was before
      And the repository in "moved" has the mark that it had in "switchyard"
      When the database can keep it again
      And T-Flow looks again how each repository stands
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | switchyard | moved  | not trusted   |
      When the human trusts the repository in "moved"
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | switchyard | moved  | ready         |

  Rule: A repository is at one place

    Scenario: It is said to be a new copy at the moment that T-Flow is opened where it was moved to
      Given a new repository in "new"
      And T-Flow was opened in "new"
      And the folder "switchyard" was moved to "moved"
      And T-Flow looked again how each repository stands
      When these come at the same moment, in this order:
        | the human says that "new" is "switchyard" of the board |
        | T-Flow is opened in "moved"                            |
      And T-Flow looks again how each repository stands
      Then "switchyard" of the board is ready in "new" if the answer was taken, and otherwise not trusted in "moved"
