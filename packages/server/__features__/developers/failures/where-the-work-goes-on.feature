Feature: Retried work goes on where there is something to go on from

  Here a piece of work is by itself, with no server around it. Its flow has two stages. In "Build" the agent
  has the steps "Write it" and "Check it", and the human has the gate "Judge it". In "Ship" the human has a
  step of their own, "Ship it".

  Scenario: In a new worktree another agent takes the place of the old one, and is told where the old files are
    Given work by itself, whose agent is on the step "Write it"
    And its agent failed with "Its worktree is gone."
    When it is retried in a new worktree of the branch "tf/one", at "/new/tf-one", with the old files left at "/old/tf-one"
    Then its state is "working"
    And it is on the branch "tf/one", in the worktree "/new/tf-one"
    And what it changes counts from the commit that the new worktree began with
    And this follows, in this order:
      | its agent is let go         |
      | its agent is told something |
    And what its agent is told contains each of these:
      | Your worktree was made anew from the branch tf/one. It is at /new/tf-one |
      | The files of the old one are still at /old/tf-one. Change nothing there. |

  Scenario: With nothing to go on from it stays failed, says why, and can be retried once more
    Given work by itself, whose agent is on the step "Write it"
    And its agent failed with "Its worktree is gone."
    When it is retried, and there is nothing to go on from: "The branch is gone too."
    Then it says that it failed with "The branch is gone too."
    And nothing follows
    And it holds no place
    When it is retried
    Then its state is "working"
