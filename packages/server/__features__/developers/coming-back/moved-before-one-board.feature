Feature: A repository that was moved before there was one board has its worktrees again once it is trusted

  An earlier version of T-Flow kept a board in each repository. That comes along when T-Flow is opened in it. It
  names the worktrees where they were then, and the folder may have been moved since.

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in.

  Background:
    Given a repository in "switchyard" with the board of an earlier version, and its work "Bump Node" with a worktree
    And somebody wrote "Not committed yet." into the file "notes.txt" of the worktree of "Bump Node"

  Scenario: They are found where they moved along, and nothing in them is touched before
    Given the folder "switchyard" was moved to "moved"
    When T-Flow is opened in "moved"
    Then the board has these repositories, in this order:
      | id    | folder | how it stands |
      | moved | moved  | not trusted   |
    And the worktree of "Bump Node" is said to be in "switchyard/.t-flow/worktrees/tf-bump-node"
    And its file ".git", now in "moved/.t-flow/worktrees/tf-bump-node", says what it said before
    When the human trusts the repository in "moved"
    Then the worktree of "Bump Node" is said to be in "moved/.t-flow/worktrees/tf-bump-node"
    And T-Flow takes "moved/.t-flow/worktrees/tf-bump-node" for a worktree of the repository in "moved"
    And all that git finds changed in "moved/.t-flow/worktrees/tf-bump-node" is "?? notes.txt"

  Scenario: Files that git does not have as that very worktree are not taken for it
    Given the folder "switchyard" was moved to "moved"
    And T-Flow was opened in "moved"
    And git has a worktree by the name "tf-bump-node" in "moved" by now that was somewhere else
    When the human trusts the repository in "moved"
    Then the worktree of "Bump Node" is said to be in "switchyard/.t-flow/worktrees/tf-bump-node"
    And its file ".git", now in "moved/.t-flow/worktrees/tf-bump-node", says what it said before

  Scenario: No hand is laid on the worktree of another repository, though a stranger's board names that
    Given a stranger's repository in "theirs", whose board and whose git folder say that the worktree of "Bump Node" is one of theirs
    And T-Flow was opened in "theirs"
    When the human trusts the repository in "theirs"
    Then the file ".git" in "switchyard/.t-flow/worktrees/tf-bump-node" says what it said before, as the link of the worktree of "Bump Node"
    And all that git finds changed in "switchyard/.t-flow/worktrees/tf-bump-node" is "?? notes.txt"
