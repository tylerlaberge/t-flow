Feature: An agent works in the worktree of its work, and nowhere else

  T-Flow looks whether that is there before an agent starts, and when it takes agents up again. Where it is gone, the
  work says so. Only the human has it made anew: with Retry, or at a gate, where there is no Retry, by writing to the
  agent.

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in.

  Background:
    Given a repository in "switchyard" that the human trusts

  Rule: An agent that is to start

    Scenario: It goes to the worktree of its work, for as long as that is there
      Given work "Bump Node" of the repository in "switchyard", with a worktree of its own
      Then an agent of "Bump Node" would go to work in "switchyard/.t-flow/worktrees/tf-bump-node"
      When somebody deleted the worktree of "Bump Node"
      And an agent is to start on "Bump Node"
      Then T-Flow refuses that, and says "Its worktree is gone: {switchyard/.t-flow/worktrees/tf-bump-node}. Retry makes it anew from the branch tf/bump-node, with what was committed there."
      And the worktree of "Bump Node" is said to be in "switchyard/.t-flow/worktrees/tf-bump-node"
      And nothing is in "switchyard/.t-flow/worktrees/tf-bump-node"

    Scenario: Work that no agent has begun gets a worktree now, from the current commit of the repository
      Given work "Bump Node" of the repository in "switchyard", which no agent has begun
      And somebody had git remove the worktree of "Bump Node", and its branch
      And the human committed "Go on" in "switchyard"
      When an agent is to start on "Bump Node"
      Then it gets a worktree of the repository in "switchyard" that is there, and the board says where
      And "Bump Node" is on the branch "tf/bump-node", which begins at the commit "Go on"

    Scenario: It is put off while its repository is not there, and nothing is made
      Given work "Bump Node" of the repository in "switchyard", which no agent has begun
      And the folder "switchyard" was moved to "away"
      When an agent is to start on "Bump Node"
      Then T-Flow puts that off, since no agent runs in "quietloop/switchyard" now
      And nothing is in "switchyard"

  Rule: Work at a gate has no Retry, so its worktree is made anew when the human writes to its agent

    Background:
      Given work "Bump Node" of the repository in "switchyard", which waits at a gate

    Scenario: It is made anew only when it is gone
      When the human writes to the agent of "Bump Node", and T-Flow looks after its worktree
      Then T-Flow makes nothing anew
      When somebody deleted the worktree of "Bump Node"
      And the human writes to the agent of "Bump Node", and T-Flow looks after its worktree
      Then T-Flow has made it anew in "switchyard/.t-flow/worktrees/tf-bump-node", with the same branch and the same first commit
      And T-Flow takes "switchyard/.t-flow/worktrees/tf-bump-node" for a worktree of the repository in "switchyard"

    Scenario: Whoever is to start there is told so, and not to use Retry
      Given somebody deleted the worktree of "Bump Node"
      When an agent is to start on "Bump Node"
      Then T-Flow refuses that, and says "Its worktree is gone: {switchyard/.t-flow/worktrees/tf-bump-node}. It is made anew from the branch tf/bump-node, with what was committed there, once you write to its agent again."

  Rule: Work that has failed has its worktree made anew when the human retries it

    Background:
      Given work "Bump Node" of the repository in "switchyard", which has failed

    Scenario: It goes on where it was, or in a worktree made anew
      When the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow makes nothing anew
      When somebody deleted the worktree of "Bump Node"
      And the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow has made it anew in "switchyard/.t-flow/worktrees/tf-bump-node", with the same branch and the same first commit

    Scenario: It does not go on when its branch is gone too
      Given somebody had git remove the worktree of "Bump Node", and its branch
      When the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow cannot make it anew, and says "Its worktree is gone: {switchyard/.t-flow/worktrees/tf-bump-node}. The branch tf/bump-node is gone too, so there is nothing to go on from."

    Scenario: It does not go on while the human has its branch checked out, and says where
      Given somebody had git remove the worktree of "Bump Node"
      And the human checked out the branch "tf/bump-node" in "switchyard", the checkout of the repository
      When the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow cannot make it anew, and says "Its worktree is gone: {switchyard/.t-flow/worktrees/tf-bump-node}. The branch tf/bump-node is checked out in {switchyard}, and git has a branch in one worktree at a time."

    Scenario: It says what git says, when git cannot make it
      Given somebody deleted the worktree of "Bump Node"
      And the branch "tf/bump-node" in "switchyard" leads to a commit that git does not have
      When the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow cannot make it anew, and says that it is gone, that it could not be made anew, and with what git failed
      And the worktree of "Bump Node" is said to be in "switchyard/.t-flow/worktrees/tf-bump-node"

    Scenario: A message has nothing made for it: the work says itself what is gone, and has Retry
      Given somebody deleted the worktree of "Bump Node"
      When the human writes to the agent of "Bump Node", and T-Flow looks after its worktree
      Then T-Flow makes nothing anew
      And nothing is in "switchyard/.t-flow/worktrees/tf-bump-node"

  Rule: Nothing is made for a Retry that is refused, since the work has not failed

    Scenario: Its agent is at work
      Given work "Bump Node" of the repository in "switchyard", with a worktree of its own
      And somebody deleted the worktree of "Bump Node"
      When the human retries "Bump Node", and T-Flow looks after its worktree
      Then T-Flow makes nothing anew
      And nothing is in "switchyard/.t-flow/worktrees/tf-bump-node"

  Rule: Agents that T-Flow takes up again

    Scenario: Those are lost that were at work or asked, and whose worktree is gone
      Given this work of the repository in "switchyard":
        | work  | state   | an agent has begun it | its worktree |
        | There | working | yes                   | is there     |
        | Gone  | working | yes                   | was deleted  |
        | Asks  | asking  | yes                   | was deleted  |
        | Waits | waiting | yes                   | was deleted  |
        | Never | working | no                    | was deleted  |
      When T-Flow takes up the agents of "switchyard" again
      Then the agents of this work are lost, and no others:
        | Gone |
        | Asks |
      When T-Flow takes up the agents of no repository
      Then no agents are lost
