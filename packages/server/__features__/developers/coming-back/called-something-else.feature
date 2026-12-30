Feature: A repository whose place is called something else now was not moved, and is trusted as it was

  The disk of a Mac takes a folder for the same however its letters are typed. And whoever moves a folder may
  leave a link in its old place. The human trusted what is at that place, and it still is.

  A folder is named from the one that they are all in, and T-Flow puts the worktrees of a repository inside of it.

  Rule: T-Flow goes on in it as if nothing had happened

    Scenario: Its agents are at work again once T-Flow starts where the letters are others
      Given the disk is one that takes two names for one if only the case of their letters differs
      And the settings leave the worktrees where T-Flow puts them by itself
      And work whose agent is on the step "Implement"
      And its agent wrote "Not committed yet." into the file "notes.txt" of its worktree
      When the human moves the folder of quietloop/switchyard to "Switchyard", and starts T-Flow there
      Then these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | Switchyard | ready         |
      And its agent is working
      And the work says that it was taken up again after a restart
      And git lists 1 worktree of the repository there
      And the file "notes.txt" of its worktree says "Not committed yet."
      And its agent goes on

  Rule: Whatever its place is called now, it is the one repository

    Here the board is by itself, with no server around it.

    Scenario Outline: <what happened>: its agents go on where their worktrees are now
      Given the disk is one <disk>
      And a repository in "Switchyard" that the human trusts
      And work "Bump Node" of the repository in "Switchyard", with a worktree of its own
      And the folder "Switchyard" was moved to "<now>", and <what> was left in its place
      When T-Flow looks again how each repository stands
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | Switchyard | <now>  | ready         |
      And the human trusts "Switchyard" of the board, and no other
      And a server was never to let go of any agents
      And the worktree of "Bump Node" is said to be in "<now>/.t-flow/worktrees/tf-bump-node"
      And an agent of "Bump Node" would go to work in "<now>/.t-flow/worktrees/tf-bump-node"

      Examples:
        | what happened                | now        | what         | disk                                                                   |
        | The case of its letters      | switchyard | nothing      | that takes two names for one if only the case of their letters differs |
        | A link leads to where it was | elsewhere  | a link to it | of any kind                                                            |

    Scenario Outline: <what happened>: it is not put on the board twice when T-Flow is opened there at once
      Given the disk is one <disk>
      And a repository in "Switchyard" that the human trusts
      And the folder "Switchyard" was moved to "<now>", and <what> was left in its place
      When T-Flow is opened in "<now>"
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | Switchyard | <now>  | ready         |

      Examples:
        | what happened                | now        | what         | disk                                                                   |
        | The case of its letters      | switchyard | nothing      | that takes two names for one if only the case of their letters differs |
        | A link leads to where it was | elsewhere  | a link to it | of any kind                                                            |

    Scenario Outline: <what happened>: the next server finds it so, and none of its agents is lost
      Given the disk is one <disk>
      And a repository in "Switchyard" that the human trusts
      And work "Bump Node" of the repository in "Switchyard", with a worktree of its own
      And the server stopped
      And the folder "Switchyard" was moved to "<now>", and <what> was left in its place
      When the next server takes the board over
      Then the board has these repositories, in this order:
        | id         | folder | how it stands |
        | Switchyard | <now>  | ready         |
      And the worktree of "Bump Node" is said to be in "<now>/.t-flow/worktrees/tf-bump-node"
      And no agent of "Switchyard" of the board is found to have lost its worktree

      Examples:
        | what happened                | now        | what         | disk                                                                   |
        | The case of its letters      | switchyard | nothing      | that takes two names for one if only the case of their letters differs |
        | A link leads to where it was | elsewhere  | a link to it | of any kind                                                            |

    Scenario: One that was never trusted is one repository all the same, and still not trusted
      Given the disk is one that takes two names for one if only the case of their letters differs
      And a new repository in "Switchyard"
      And T-Flow was opened in "Switchyard"
      And the folder "Switchyard" was moved to "switchyard", and nothing was left in its place
      When T-Flow is opened in "switchyard"
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | Switchyard | switchyard | not trusted   |

    Scenario: Its work gets one worktree when it is made anew, and not one more each time
      Given the disk is one that takes two names for one if only the case of their letters differs
      And a repository in "Switchyard" that the human trusts
      And work "Bump Node" of the repository in "Switchyard", with a worktree of its own
      And the folder "Switchyard" was moved to "switchyard", and nothing was left in its place
      And T-Flow looked again how each repository stands
      And somebody deleted the worktree of "Bump Node"
      When T-Flow makes the worktree of "Bump Node" anew
      Then that is in "switchyard/.t-flow/worktrees/tf-bump-node"
      And git lists 1 worktree of the repository in "Switchyard", beside its main checkout

  Rule: A link that leads to another repository of the board makes none of the other

    Here the board is by itself, with no server around it.

    Scenario: Each stays what it is called, and whoever opens T-Flow by the link gets the one that it leads to
      Given a repository in "switchyard" that the human trusts
      And a new repository in "ledger", with no remote
      And T-Flow was opened in "ledger"
      And the folder "ledger" was deleted
      And a link to "switchyard" was put in the place of "ledger"
      When T-Flow looks again how each repository stands
      Then "ledger" of the board is said to be in "ledger", and "switchyard" in "switchyard"
      When T-Flow is opened in "ledger"
      Then T-Flow has found "switchyard" of the board in "ledger"
      And "switchyard" of the board is ready
