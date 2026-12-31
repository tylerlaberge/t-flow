Feature: A repository on the board is one copy, wherever in it T-Flow is opened

  Agents run in the copy that the human trusted, and in no other that comes to its place. Whoever opens T-Flow in any
  part of that copy gets the one repository.

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in. The
  remote of each repository is git@github.com:quietloop/switchyard.git.

  Rule: What the human trusts is that one copy

    Scenario: A new clone in its place is another repository, and is not trusted
      Given a repository in "switchyard" that the human trusts
      And the folder "switchyard" was moved to "away"
      And the human cloned "away" into "switchyard"
      And T-Flow looked again how each repository stands
      When T-Flow is opened in "switchyard"
      Then the board has these repositories, in this order:
        | id           | folder     | how it stands |
        | switchyard   | switchyard | not there     |
        | switchyard-2 | switchyard | not trusted   |
      And agents run in no repository

    Scenario: So is another copy that the human trusts, when that is put in its place
      Given a repository in "mine" that the human trusts
      And a repository in "theirs" that the human trusts
      And the folder "mine" was deleted
      And the folder "theirs" was copied to "mine", with all that is in it
      When T-Flow looks again how each repository stands
      Then the board has these repositories, in this order:
        | id     | folder | how it stands |
        | mine   | mine   | not there     |
        | theirs | theirs | ready         |

    Scenario: To say it several times at the same moment is to say it once
      Given a new repository in "switchyard"
      And T-Flow was opened in "switchyard"
      When the human says 3 times at the same moment that they trust the repository in "switchyard"
      And T-Flow looks again how each repository stands
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |
      And since the server started, it was to do just this:
        | take up the work of switchyard |

  Rule: It is seen from the checkouts that the human works in

    Scenario: From its main checkout, once the worktree is gone that T-Flow was opened in
      Given a new repository in "switchyard"
      And the human has a worktree of the repository in "switchyard" in "beside", which is no work of the board
      And T-Flow was opened in "beside"
      And the human trusts the repository in "beside"
      And "switchyard" of the board is seen from "beside", and is "ready"
      When the folder "beside" is deleted
      And T-Flow looks again how each repository stands
      Then "switchyard" of the board is seen from "switchyard", and is "ready"

    Scenario: From any other there is, when it is a bare repository and has no main checkout
      Given a new repository in "made"
      And the human cloned "made" into "switchyard.git", as a bare repository
      And the human has worktrees of "switchyard.git" in "agents", "one", "two" and "three"
      And T-Flow was opened in "three"
      And the human trusts the repository in "three"
      And the worktree in "agents" is that of an agent
      When the human has git remove the worktrees "three" and "one" of "switchyard.git"
      And T-Flow looks again how each repository stands
      Then "switchyard" of the board is seen from "two", and is "ready"
      When the human has git remove the worktree "two" of "switchyard.git"
      And T-Flow looks again how each repository stands
      Then "switchyard" of the board is seen from "two", and is "not there"

    Scenario: Never from the worktree of an agent, though somebody opens T-Flow in it
      Given a repository in "switchyard" that the human trusts
      And work "Bump Node" of the repository in "switchyard", with a worktree of its own
      When T-Flow is opened in "switchyard/.t-flow/worktrees/tf-bump-node"
      Then T-Flow has found "switchyard" of the board in "switchyard/.t-flow/worktrees/tf-bump-node"
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |

    Scenario: Nor from one that is left over, and that no work has any more
      Given a repository in "switchyard" that the human trusts
      And a worktree of the repository in "switchyard" that is left over in "switchyard/.t-flow/worktrees/tf-bump-node"
      When T-Flow is opened in "switchyard/.t-flow/worktrees/tf-bump-node"
      Then T-Flow has found "switchyard" of the board in "switchyard/.t-flow/worktrees/tf-bump-node"
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |

    Scenario: Nor from a folder that only says that it is one of its checkouts
      Given a repository in "mine" that the human trusts
      And a folder "theirs" whose file ".git" leads to the git folder of "mine"
      When T-Flow is opened in "theirs"
      Then the board has these repositories, in this order:
        | id   | folder | how it stands |
        | mine | mine   | ready         |

  Rule: Two spellings of one folder are one repository

    Scenario: The human types its name in other letters, where the disk takes the two for one
      Given the disk is one that takes two names for one if only the case of their letters differs
      And a new repository in "Switchyard"
      And T-Flow was opened in "Switchyard"
      When T-Flow is opened in "switchyard"
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | Switchyard | Switchyard | not trusted   |
