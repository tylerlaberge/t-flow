Feature: A repository whose folder was moved or renamed is the same one at another place

  T-Flow knows it by the mark that it left in it, and asks once more whether the human trusts it there. Its
  worktrees come along, with what was not committed.

  Rule: Its work goes on once the human trusts it where it is now

    Here quietloop/switchyard was in the folder "switchyard". A folder is named from the one that they are all in,
    and T-Flow puts the worktrees of a repository inside of it.

    Background:
      Given the settings leave the worktrees where T-Flow puts them by itself

    Scenario: It is on the board once, at its new place, and its work can be approved after the human has trusted it
      Given work that waits at the gate "Approve the plan"
      When the human moves the folder of quietloop/switchyard to "archive/switchyard-2026", and starts T-Flow there
      Then these repositories are on the board, in this order:
        | id         | name                 | folder                  | how it stands |
        | switchyard | quietloop/switchyard | archive/switchyard-2026 | not trusted   |
      And T-Flow asks whether the human trusts the repository there, and names no other that it may be
      When the human trusts the repository there
      And the human approves
      Then the work is on the step "Write the tests first" of the stage "TDD", in cycle 1
      And the work is of the repository "switchyard"

    Scenario: Its agents go on in their worktrees, with what was not committed
      Given work whose agent is on the step "Implement"
      And its agent wrote "Not committed yet." into the file "notes.txt" of its worktree
      And the human moved the folder of quietloop/switchyard to "archive/switchyard", and started T-Flow there
      When the human trusts the repository there
      Then its agent is working
      And the work says that it was taken up again after a restart
      And its worktree has moved along from "switchyard" to "archive/switchyard", with the branch of the work checked out
      And the file "notes.txt" of its worktree says "Not committed yet."
      And its agent goes on

  Rule: Nothing in it is changed before the human trusts it there

    Here the board is by itself, with no server around it. The remote of each repository is
    git@github.com:quietloop/switchyard.git, unless it says otherwise.

    Background:
      Given a repository in "switchyard" that the human trusts

    Scenario: What git has of a worktree is mended only then
      Given work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And somebody wrote "Not committed yet." into the file "notes.txt" of the worktree of "Bump Node"
      And the folder "switchyard" was moved to "archive/switchyard"
      When T-Flow is opened in "archive/switchyard"
      Then the board has these repositories, in this order:
        | id         | folder             | how it stands |
        | switchyard | archive/switchyard | not trusted   |
      And the worktree of "Bump Node" is said to be in "switchyard/.t-flow/worktrees/tf-bump-node"
      And its file ".git", now in "archive/switchyard/.t-flow/worktrees/tf-bump-node", says what it said before
      When the human trusts the repository in "archive/switchyard"
      Then the board has these repositories, in this order:
        | id         | folder             | how it stands |
        | switchyard | archive/switchyard | ready         |
      And the worktree of "Bump Node" is said to be in "archive/switchyard/.t-flow/worktrees/tf-bump-node"
      And T-Flow takes "archive/switchyard/.t-flow/worktrees/tf-bump-node" for a worktree of the repository in "archive/switchyard"
      And all that git finds changed in "archive/switchyard/.t-flow/worktrees/tf-bump-node" is "?? notes.txt"

    Scenario: It stays where the board has it while T-Flow refuses to open it at the new place
      Given the folder "switchyard" was moved to "moved"
      And somebody put a link in the place of ".t-flow/worktrees" in "moved"
      When T-Flow is opened in "moved"
      Then T-Flow refuses that, and says first of all "T-Flow did not start: .t-flow/worktrees is a symbolic link."
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |

  Rule: Worktrees outside of it are of it still, and none of another repository

    Here the board is by itself, with no server around it.

    Scenario: git is told where it is now of each worktree of its own, and nothing is changed in any other
      Given a repository in "switchyard" that the human trusts
      And a repository in "ledger" that the human trusts, with no remote
      And work "One" of the repository in "switchyard", whose worktree is in "mine"
      And the human has a worktree of the repository in "switchyard" in "own", which is no work of the board
      And work "Two" of the repository in "switchyard", said to be in "theirs", which is a worktree of the repository in "ledger"
      And work "Three" of the repository in "switchyard", said to be in "stray/tf-three", which was a worktree of a repository that is gone
      And the folder "switchyard" was moved to "moved"
      And T-Flow was opened in "moved"
      When the human trusts the repository in "moved"
      Then T-Flow takes "mine" for a worktree of the repository in "moved"
      And T-Flow takes "own" for a worktree of the repository in "moved"
      And T-Flow does not take "theirs" for a worktree of the repository in "moved"
      And the worktree of "Two" is said to be in "theirs"
      And its file ".git", now in "theirs", says what it said before
      And the worktree of "Three" is said to be in "stray/tf-three"
      And its file ".git", now in "stray/tf-three", says what it said before

  Rule: The copy at the place where the human trusted it is the one that is meant

    Here the board is by itself, with no server around it.

    Background:
      Given a repository in "switchyard" that the human trusts
      And the folder "switchyard" was copied to "copy", with all that is in it

    Scenario: While the first is there, a copy of its folder is another repository
      When T-Flow is opened in "copy"
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |
        | copy       | copy       | not trusted   |

    Scenario: While the first is on a disk that is not plugged in, a copy is taken for it, until that is back
      Given T-Flow was opened in "copy"
      And the folder "switchyard" was moved to "unplugged"
      And T-Flow looked again how each repository stands
      When T-Flow is opened in "copy"
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | switchyard | copy   | not trusted   |
      Given the folder "unplugged" was moved to "switchyard"
      When T-Flow is opened in "switchyard"
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |
