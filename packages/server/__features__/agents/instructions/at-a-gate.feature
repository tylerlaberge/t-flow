Feature: At a gate an agent is told no step

  What a gate says is for the human to do. The agent is there to answer them, and nothing else.

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Scenario: Whatever happens to the work there, its agent is told nothing, and the gate stays open
    Given work by itself, that waits at the gate "Judge it"
    When T-Flow takes it up again
    Then nothing follows
    When its agent fails with "API error 529: overloaded."
    Then nothing follows
    When its agent is refused, since the weekly limit of the plan is reached
    Then nothing follows
    When that limit is taken to have reset
    Then nothing follows
    When its worktree is found to be gone
    Then nothing follows
    And its state is "waiting"

  Rule: Where the worktree was made anew for a message of the human's, the agent is told that first

    Scenario: The agent of the old worktree is let go, and the next is told where it is, and that the work waits
      Given work by itself, that waits at the gate "Judge it"
      When the human writes to its agent, for which a new worktree of the branch "tf/limit" was made at "/anew/tf-limit"
      Then this follows, in this order:
        | its agent is let go         |
        | its agent is told something |
      And it is on the branch "tf/limit", in the worktree "/anew/tf-limit"
      And what it changes counts from the commit that the new worktree began with
      And its state is "waiting"
      And what its agent is told contains each of these:
        | Your worktree was made anew from the branch tf/limit. It is at /anew/tf-limit |
        | The work waits for the human now, at "Build · Judge it"                       |
      And what its agent is told contains none of these:
        | Your step now |
      And it is told as words from outside

    Scenario: Work that has left the gate by then stays where it is
      Given work by itself, whose agent is on the step "Write it"
      When the human writes to its agent, for which a new worktree of the branch "tf/limit" was made at "/anew/tf-limit"
      Then nothing follows
      And it is on the branch "tf/rate-limit-the-events-api", in the worktree "/worktrees/tf-rate-limit-the-events-api"

    Scenario: An agent whose worktree is there is told nothing of it
      Given work by itself, that waits at the gate "Judge it"
      When the human writes to its agent, whose worktree is there
      Then nothing follows
      And it is on the branch "tf/rate-limit-the-events-api", in the worktree "/worktrees/tf-rate-limit-the-events-api"
