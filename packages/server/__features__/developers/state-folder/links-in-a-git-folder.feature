Feature: T-Flow writes through no link in a git folder

  T-Flow leaves its mark in ".git/t-flow" of a repository when the human trusts it. Whoever packs up a repository
  with its ".git" can put a link there, to any place on the machine: T-Flow would write there, or take the mark
  of another repository for that of this one.

  Rule: A repository with such a link is not opened

    Scenario Outline: "<place>" leads to that of a repository that the human trusts
      Given a repository in "mine" that the human trusts
      And a new repository in "theirs"
      And a link to "mine/<place>" was put in the place of "theirs/<place>"
      When T-Flow is opened in "theirs"
      Then T-Flow refuses that, and says first of all "T-Flow did not open this repository: <place> is a symbolic link."
      And the board has these repositories, in this order:
        | id   | folder | how it stands |
        | mine | mine   | ready         |
      And the mark in "mine" is still the one that T-Flow left there

      Examples:
        | place            |
        | .git/t-flow      |
        | .git/t-flow/mark |

  Rule: Nor is one trusted where the link was put there after it was opened

    Scenario Outline: "<place>" leads to a place outside of the repository by then
      Given a new repository in "theirs"
      And T-Flow was opened in "theirs"
      And an empty folder "elsewhere"
      And a link to "<target>" was put in the place of "theirs/<place>"
      When the human trusts the repository in "theirs"
      Then T-Flow refuses that, and says first of all "T-Flow did not open this repository: <place> is a symbolic link."
      And the folder "elsewhere" is still empty
      And the human trusts no repository of the board

      Examples:
        | place            | target         |
        | .git/t-flow      | elsewhere      |
        | .git/t-flow/mark | elsewhere/mark |
