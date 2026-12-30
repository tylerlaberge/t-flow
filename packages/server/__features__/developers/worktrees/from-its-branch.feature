Feature: What a worktree is made anew from is the branch of the work

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in. T-Flow
  puts the worktrees of a repository in ".t-flow/worktrees" there, and names each for its branch.

  Background:
    Given a repository in "switchyard" that the human trusts
    And work "Bump Node" of the repository in "switchyard", with a worktree of its own

  Scenario: It is where it was, with what was committed on the branch
    Given the agent of "Bump Node" committed the file "done.txt", which says "Done."
    And somebody deleted the worktree of "Bump Node"
    When T-Flow makes the worktree of "Bump Node" anew
    Then that is in "switchyard/.t-flow/worktrees/tf-bump-node", with the branch "tf/bump-node" checked out
    And the file "done.txt" there says "Done."
    And T-Flow takes "switchyard/.t-flow/worktrees/tf-bump-node" for a worktree of the repository in "switchyard"

  Scenario: In a new clone it is made from the branch as that was pushed
    Given the agent of "Bump Node" committed "Do it"
    And the human cloned "switchyard" into "clone", and trusts the repository there
    And the repository in "clone" has the branch "tf/bump-node" only as it was pushed
    When T-Flow makes the worktree of "Bump Node" anew in the repository in "clone"
    Then that is in "clone/.t-flow/worktrees/tf-bump-node", with the branch "tf/bump-node" checked out
    And the last commit there is "Do it"
    And the repository in "clone" has the branch "tf/bump-node" itself

  Scenario: Where the branch is nowhere there is nothing to make it from
    Given somebody had git remove the worktree of "Bump Node", and its branch
    When T-Flow makes the worktree of "Bump Node" anew
    Then T-Flow says that there is no such branch, and makes none
    And nothing is in "switchyard/.t-flow/worktrees/tf-bump-node"

  Rule: An agent may check out what it likes in its worktree, and the work still goes on from its own branch

    Scenario: The agent had another branch checked out, which stays as it is
      Given the agent of "Bump Node" made the branch "try-it", and committed "Tried" there
      And somebody deleted the worktree of "Bump Node"
      When T-Flow makes the worktree of "Bump Node" anew
      Then that is in "switchyard/.t-flow/worktrees/tf-bump-node", with the branch "tf/bump-node" checked out
      And the last commit of the branch "try-it" in "switchyard" is "Tried"

    Scenario: The agent was in the middle of a rebase of its branch, which git still knows by the old worktree
      Given the agent of "Bump Node" committed the file "one.txt", which says "Mine"
      And a rebase of the branch of "Bump Node" stopped at another file "one.txt", which says "Theirs"
      And somebody deleted the worktree of "Bump Node"
      When T-Flow makes the worktree of "Bump Node" anew
      Then that is in "switchyard/.t-flow/worktrees/tf-bump-node-2", with the branch "tf/bump-node" checked out
      And the file "one.txt" there says "Mine"
      And git still has a worktree in "switchyard/.t-flow/worktrees/tf-bump-node" on its list, at the commit "Theirs"

  Rule: git has a branch in one worktree at a time, and T-Flow does not go to where somebody else works on it

    Scenario Outline: The human has the branch checked out in <where>
      Given somebody had git remove the worktree of "Bump Node"
      And the human checked out the branch "tf/bump-node" in "<folder>", <where>
      When T-Flow makes the worktree of "Bump Node" anew
      Then T-Flow refuses that, and says "The branch tf/bump-node is checked out in {<folder>}, and git has a branch in one worktree at a time."

      Examples:
        | where                          | folder     |
        | a worktree of their own        | mine       |
        | the checkout of the repository | switchyard |

    Scenario: The agent of other work has it checked out
      Given work "Write docs" of the repository in "switchyard", with a worktree of its own
      And somebody had git remove the worktree of "Bump Node"
      And the agent of "Write docs" checked out the branch "tf/bump-node"
      When T-Flow makes the worktree of "Bump Node" anew
      Then T-Flow refuses that, and says "The branch tf/bump-node is checked out in {switchyard/.t-flow/worktrees/tf-write-docs}, and git has a branch in one worktree at a time."

  Rule: It is made once

    Scenario: T-Flow is asked for it twice at the same moment
      Given somebody deleted the worktree of "Bump Node"
      When T-Flow is asked twice at the same moment to make the worktree of "Bump Node" anew
      Then both times that is in "switchyard/.t-flow/worktrees/tf-bump-node", with the branch "tf/bump-node" checked out
      And git lists 1 worktree of the repository in "switchyard", beside its main checkout

    Scenario: A server made it, and was cut off before the board could say so
      Given the link of the worktree of "Bump Node" was deleted, and its other files are still there
      And T-Flow made the worktree of "Bump Node" anew, and was cut off before the board said so
      When T-Flow makes the worktree of "Bump Node" anew
      Then that is in "switchyard/.t-flow/worktrees/tf-bump-node-2", with the branch "tf/bump-node" checked out
      And nothing is in "switchyard/.t-flow/worktrees/tf-bump-node-3"
