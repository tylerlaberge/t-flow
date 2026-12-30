Feature: No two pieces of work get one place or one branch, whatever has become of their worktrees

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in. T-Flow
  puts the worktrees of a repository in ".t-flow/worktrees" there, unless it says otherwise, and names each for its
  branch.

  Rule: What is in a place is taken for a worktree of a repository only when it is one

    Scenario: What T-Flow makes of a place
      Given a repository in "switchyard" that the human trusts
      And a repository in "ledger" that the human trusts
      And work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And work "Close November" of the repository in "ledger", with a worktree of its own
      And an empty folder "plain"
      And a link to "switchyard/.t-flow/worktrees/tf-bump-node" was put in the place of "link"
      Then the repository in "switchyard" takes what is in these places for this:
        | place                                      | what it is             |
        | switchyard/.t-flow/worktrees/tf-bump-node  | a worktree of its own  |
        | link                                       | a worktree of its own  |
        | ledger/.t-flow/worktrees/tf-close-november | no worktree of its own |
        | switchyard                                 | no worktree of its own |
        | switchyard/.t-flow/worktrees               | no worktree of its own |
        | plain                                      | no worktree of its own |
        | nowhere                                    | nothing                |
      When somebody deleted the worktree of "Bump Node"
      Then the repository in "switchyard" takes what is in these places for this:
        | place                                     | what it is |
        | switchyard/.t-flow/worktrees/tf-bump-node | nothing    |

    Scenario: Files of a repository that was deleted are cut off, though git has another worktree by their name
      Given a repository in "switchyard" that the human trusts
      And the human has a worktree of the repository in "switchyard" in "outside/bump-node", which is no work of the board
      And the folder "switchyard" was deleted
      And a repository in "switchyard" that the human trusts
      Then the repository in "switchyard" takes what is in these places for this:
        | place             | what it is             |
        | outside/bump-node | files that are cut off |
      When the human has a worktree of the repository in "switchyard" in "elsewhere/bump-node", which is no work of the board
      Then git says in "outside/bump-node" that this is the branch "elsewhere/bump-node"
      And the repository in "switchyard" takes what is in these places for this:
        | place               | what it is             |
        | outside/bump-node   | files that are cut off |
        | elsewhere/bump-node | a worktree of its own  |

  Rule: New work gets a place that is free

    Scenario: Several repositories may have their worktrees in one folder, and ask for the same one at the same moment
      Given a new repository in "one"
      And a new repository in "two"
      And a new repository in "three"
      When each of "one", "two" and "three" has a worktree made for "Bump Node" at the same moment, all in the folder "worktrees"
      Then the three are in different places, and each is a worktree of its own repository

    Scenario: A deleted worktree is in nobody's way, though git still has it on its list
      Given a repository in "switchyard" that the human trusts
      And work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And somebody deleted the worktree of "Bump Node"
      And the work "Bump Node" was taken off the board, and git still has its worktree on the list, but not its branch
      When there is new work "Bump Node" of the repository in "switchyard"
      Then "Bump Node" is on the branch "tf/bump-node", in "switchyard/.t-flow/worktrees/tf-bump-node"
      And T-Flow takes "switchyard/.t-flow/worktrees/tf-bump-node" for a worktree of the repository in "switchyard"

    Scenario: The branch and the place of other work are not given out again while they are gone
      Given a repository in "switchyard" that the human trusts
      And work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And somebody had git remove the worktree of "Bump Node", and its branch
      And work "Write docs" of the repository in "switchyard", said to be in "switchyard/.t-flow/worktrees/tf-bump-node-2", where nothing is
      Then new work "Bump Node" of the repository in "switchyard" would get the branch "tf/bump-node-2"
      When there is new work "Bump Node" of the repository in "switchyard"
      Then "Bump Node" is on the branch "tf/bump-node-2", in "switchyard/.t-flow/worktrees/tf-bump-node-2-2"
      When there is to be new work "Else" of the repository in "switchyard", on the branch "tf/bump-node"
      Then T-Flow refuses that, and says "Other work on the board has the branch tf/bump-node."
