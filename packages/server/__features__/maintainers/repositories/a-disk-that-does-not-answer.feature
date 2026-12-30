Feature: A disk that does not answer holds up nobody else, and may only be slow

  A network drive that lost its network says nothing at all, and nobody can tell at first whether it is gone. So for a
  minute T-Flow takes it for slow: nothing new is done there, and none of its agents is let go. After that it takes
  the repository to be gone.

  Here the board is by itself, with no server around it. The repository "slow" is on that disk. The remote of each
  repository is git@github.com:quietloop/switchyard.git.

  Background:
    Given a repository in "slow" that the human trusts

  Rule: While it may only be slow

    Scenario: The other repositories go on, and it keeps its agents, but may not be changed
      Given a repository in "other" that the human trusts
      And the disk of "slow" says nothing at all any more
      When T-Flow looks again how each repository stands, and somebody is to change something in each
      Then that is refused in "slow", with the code "repository_not_there", and allowed in "other"
      And it all took less than 6 seconds
      And the board has these repositories, in this order:
        | id    | folder | how it stands |
        | slow  | slow   | ready         |
        | other | other  | ready         |
      And since the server started, it was to do just this:
        | take up the work of slow  |
        | take up the work of other |

    Scenario: An agent that is to start there waits, and starts once the disk answers
      Given work "Bump Node" of the repository in "slow", with a worktree of its own
      And the disk of "slow" answers nobody for the next 4.5 seconds
      When it is asked whether an agent may work on "Bump Node", and whether "slow" is ready
      Then both are so, and neither was said before the disk answered

    Scenario: git is asked again when it takes too long over a worktree
      Given work "Bump Node" of the repository in "slow", with a worktree of its own
      And git takes too long over a worktree of "slow" 2 times out of 3
      When it is asked whether an agent may work on "Bump Node"
      Then it may
      And an agent of "Bump Node" would go to work in "slow/.t-flow/worktrees/tf-bump-node"
      And git was asked 6 times in all

    Scenario: Where the repository goes meanwhile, nothing fails, and the agent is put off
      Given work "Bump Node" of the repository in "slow", with a worktree of its own
      And git takes too long over a worktree of "slow", and the folder "slow" is moved to "away" meanwhile
      When an agent is to start on "Bump Node"
      Then T-Flow puts that off, since no agent runs in "quietloop/switchyard" now

    Scenario: Where git alone does not answer, that is an error after a few times, and no agent waits for ever
      Given work "Bump Node" of the repository in "slow", which has failed
      And git takes too long over a worktree of "slow", each time
      When an agent is to start on "Bump Node"
      Then T-Flow fails with "git rev-parse failed: git did not end in 20 seconds."
      And git was asked 4 times in all
      When the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow cannot make it anew, and says "Its worktree could not be seen: git rev-parse failed: git did not end in 20 seconds."

    Scenario: A new copy is not said to be the one on that disk, nor taken for it
      Given the disk of "slow" says nothing at all any more
      And a new repository in "new"
      And T-Flow was opened in "new"
      And T-Flow looked again how each repository stands
      Then the repository in "new" may be none of the board
      When the human says that the repository in "new" is "slow" of the board
      Then T-Flow refuses that, and says 'T-Flow does not take this repository for "slow". Trust it as one of its own, or not at all.'

  Rule: After a minute it is taken to be gone

    Scenario: The seconds count in which somebody looked, and not the night that a Mac slept
      Given the disk of "slow" answers with an error from now on
      When T-Flow looks again, and once more after 8 hours in which nobody looked
      Then "slow" of the board is ready, though its disk may only be slow
      When T-Flow looks 2 times more, every 15 seconds
      Then "slow" of the board is ready, though its disk may only be slow
      When T-Flow looks 3 times more, every 15 seconds
      Then the board has these repositories, in this order:
        | id   | folder | how it stands |
        | slow | slow   | not there     |
      And the last thing that a server is to do is to let go of the agents of "slow"

    Scenario: A repository that was moved from there is known once the disk says that it is gone, and holds up no start
      Given work "Bump Node" of the repository in "slow", with a worktree of its own
      And the folder "slow" was moved to "moved"
      And the server stopped
      And where "slow" was, the disk says nothing at all to the next server
      When the next server starts in "moved"
      Then the board has these repositories, in this order:
        | id    | folder | how it stands |
        | slow  | slow   | not there     |
        | moved | moved  | not trusted   |
      And the repository in "moved" may be none of the board
      When T-Flow is opened in "moved"
      Then T-Flow refuses that, and says "This may be quietloop/switchyard, moved here from {slow}, and the disk there does not answer now. Try again in a minute."
      When the disk says that nothing is there any more, and T-Flow looks again how each repository stands
      And T-Flow is opened in "moved"
      Then the board has these repositories, in this order:
        | id   | folder | how it stands |
        | slow | moved  | not trusted   |
      And this work is of "slow", and none is of "moved":
        | Bump Node |
