Feature: T-Flow says which repository of the board a new copy may be

  It may be one that the human trusted, whose own copy is gone, and that has the same remote. That is a question
  for the human, and nothing more.

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in.
  The remote of each repository is git@github.com:quietloop/switchyard.git, unless it says otherwise.

  Rule: It is one that the human trusted

    Scenario: One that they did not trust may be a stranger's, and is not named
      Given a repository in "mine/switchyard" that the human trusts
      And a new repository in "theirs/switchyard"
      And T-Flow was opened in "theirs/switchyard"
      And work "Run what I say" of the repository in "theirs/switchyard", with a worktree of its own
      And the folder "mine/switchyard" was deleted
      And the folder "theirs/switchyard" was deleted
      And T-Flow looked again how each repository stands
      And a new repository in "new/switchyard"
      When T-Flow is opened in "new/switchyard"
      Then the board has these repositories, in this order:
        | id           | folder            | how it stands |
        | switchyard   | mine/switchyard   | not there     |
        | switchyard-2 | theirs/switchyard | not there     |
        | switchyard-3 | new/switchyard    | not trusted   |
      And the repository in "new/switchyard" may be "switchyard" of the board

    Scenario: A copy that has work of its own is none of them, so that nothing gets mixed
      Given a repository in "mine" that the human trusts
      And the folder "mine" was deleted
      And T-Flow looked again how each repository stands
      And a new repository in "theirs"
      And T-Flow was opened in "theirs"
      And work "Run what I say" of the repository in "theirs", with a worktree of its own
      When T-Flow is opened in "theirs"
      Then the repository in "theirs" may be none of the board
      When the human says that the repository in "theirs" is "mine" of the board
      Then T-Flow refuses that, and says 'T-Flow does not take this repository for "mine". Trust it as one of its own, or not at all.'
      And the human trusts "mine" of the board, and no other

  Rule: Of several, it is the one that was at the same place, or else the one with the most unfinished work

    Scenario Outline: In the folder "<folder>" it may be "<id>"
      Given these repositories that the human trusts, with work that is not finished:
        | folder | pieces of work |
        | one    | 1              |
        | two    | 3              |
        | three  | 0              |
      And the folder "one" was deleted
      And the folder "two" was deleted
      And the folder "three" was deleted
      And T-Flow looked again how each repository stands
      And a new repository in "<folder>"
      When T-Flow is opened in "<folder>"
      Then the repository in "<folder>" may be this one of the board:
        | its id               | <id>                 |
        | its name             | quietloop/switchyard |
        | the folder it was in | <id>                 |
        | its unfinished work  | <unfinished>         |

      Examples:
        | folder | id  | unfinished |
        | new    | two | 3          |
        | one    | one | 1          |

  Rule: One that never had a remote is known by its place, and only when the new copy has none either

    Background:
      Given a repository in "switchyard" that the human trusts, with no remote
      And the folder "switchyard" was deleted
      And T-Flow looked again how each repository stands

    Scenario: At another place it is not named
      Given a new repository in "new", with no remote
      When T-Flow is opened in "new"
      Then the repository in "new" may be none of the board

    Scenario: At its place it is named once the new copy has no remote either
      Given a new repository in "switchyard"
      When T-Flow is opened in "switchyard"
      Then the repository in "switchyard" may be none of the board
      Given the remote of the repository in "switchyard" was taken away
      When T-Flow is opened in "switchyard"
      Then the repository in "switchyard" may be "switchyard" of the board
      And the board has these repositories, in this order:
        | id           | folder     | how it stands |
        | switchyard   | switchyard | not there     |
        | switchyard-2 | switchyard | not trusted   |

  Rule: The remote that counts is the last one that T-Flow saw

    Scenario: One that got its remote long after T-Flow was opened in it is known by that
      Given a repository in "switchyard" that the human trusts, with no remote
      And the repository in "switchyard" got the remote of the others
      And T-Flow read again what each repository is called, and which remote it has
      And the folder "switchyard" was deleted
      And T-Flow read again what each repository is called, and which remote it has
      And T-Flow looked again how each repository stands
      And a new repository in "new"
      When T-Flow is opened in "new"
      Then the repository in "new" may be this one of the board:
        | its id               | switchyard           |
        | its name             | quietloop/switchyard |
        | the folder it was in | switchyard           |
        | its unfinished work  | 0                    |
