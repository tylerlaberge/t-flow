Feature: What is left of a worktree is left alone when it is made anew

  It may be the only copy there is. So T-Flow deletes nothing and writes over nothing: where anything is left at the
  place of the old worktree, the new one goes beside it.

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in. T-Flow
  puts the worktrees of a repository in ".t-flow/worktrees" there, and names each for its branch.

  Background:
    Given a repository in "switchyard" that the human trusts
    And work "Bump Node" of the repository in "switchyard", with a worktree of its own

  Scenario: Files that still lie at its place stay as they are
    Given somebody wrote "The only copy." into the file "notes.txt" of the worktree of "Bump Node"
    And the link of the worktree of "Bump Node" was deleted, and its other files are still there
    When T-Flow makes the worktree of "Bump Node" anew
    Then that is in "switchyard/.t-flow/worktrees/tf-bump-node-2", with the branch "tf/bump-node" checked out
    And the file "notes.txt" in "switchyard/.t-flow/worktrees/tf-bump-node" says "The only copy."
    And all that git finds changed in "switchyard/.t-flow/worktrees/tf-bump-node-2" is ""

  Scenario: So does the way to a commit that is on no branch, which git alone knows by the old worktree
    Given the agent of "Bump Node" had no branch checked out, and committed "Loose"
    And somebody deleted the worktree of "Bump Node"
    When T-Flow makes the worktree of "Bump Node" anew
    Then that is in "switchyard/.t-flow/worktrees/tf-bump-node-2", with the branch "tf/bump-node" checked out
    And git still has a worktree in "switchyard/.t-flow/worktrees/tf-bump-node" on its list, at the commit "Loose"

  Scenario: So does a worktree that the human had git lock, as for a disk that comes and goes
    Given the human had git lock the worktree of "Bump Node"
    And the folder "switchyard/.t-flow/worktrees/tf-bump-node" was moved to "unplugged"
    When T-Flow makes the worktree of "Bump Node" anew
    Then that is in "switchyard/.t-flow/worktrees/tf-bump-node-2", with the branch "tf/bump-node" checked out
    When the folder "unplugged" is moved to "switchyard/.t-flow/worktrees/tf-bump-node"
    Then T-Flow takes "switchyard/.t-flow/worktrees/tf-bump-node" for a worktree of the repository in "switchyard"

  Scenario: What was on a disk that is not plugged in is all there once that is back
    Given work "Write docs" of the repository in "switchyard", with a worktree of its own
    And the worktrees of "Bump Node" and "Write docs" are in "external/bump-node" and "external/write-docs", where the settings had them before
    And the agent of "Bump Node" staged the new file "staged.txt", and did not commit it
    And the folder "external" was moved to "unplugged"
    When T-Flow makes the worktree of "Bump Node" anew
    Then that is in "switchyard/.t-flow/worktrees/tf-bump-node", with the branch "tf/bump-node" checked out
    When T-Flow takes back the worktree that it made
    And the folder "unplugged" is moved to "external"
    Then nothing is in "switchyard/.t-flow/worktrees/tf-bump-node"
    And T-Flow takes "external/bump-node" for a worktree of the repository in "switchyard"
    And T-Flow takes "external/write-docs" for a worktree of the repository in "switchyard"
    And all that git finds changed in "external/bump-node" is "A  staged.txt"
