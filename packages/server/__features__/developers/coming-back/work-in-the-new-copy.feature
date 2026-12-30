Feature: In a new copy, work goes on from what was pushed, and says what is gone

  What was in the old copy alone is gone, and T-Flow makes nothing up for it. Work that an agent was on says so,
  and starts nothing over by itself.

  Here quietloop/switchyard was in the folder "switchyard", with the worktrees that T-Flow made inside of it,
  unless a scenario says otherwise.

  Rule: Work that an agent was on says that its worktree is gone, and what there is to go on from

    Background:
      Given the settings leave the worktrees where T-Flow puts them by itself

    Scenario: Nobody pushed its branch, so there is nothing to go on from
      Given every branch of quietloop/switchyard was pushed
      And work whose agent is on the step "Implement"
      When the human deletes their copy, clones it again into "switchyard" and starts T-Flow there
      And the human says that the new copy is the one they had
      Then the work comes to have failed on the step "Implement", and needs the human
      And it failed for this reason, with the worktree and the branch that it had:
        | Its worktree is gone: {worktree}.                                   |
        | The branch {branch} is gone too, so there is nothing to go on from. |
      And its agent was told nothing more than before
      And the new copy has no worktrees, and only the branch "main"

    Scenario: To retry it then says the same once more
      Given every branch of quietloop/switchyard was pushed
      And work whose agent is on the step "Implement"
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      And the human said that the new copy is the one they had
      When the human retries the work
      Then the work comes to have failed on the step "Implement", and needs the human
      And it failed for this reason, with the worktree and the branch that it had:
        | Its worktree is gone: {worktree}.                                   |
        | The branch {branch} is gone too, so there is nothing to go on from. |
      And the session ends with these lines:
        | what                       |
        | the human retried the work |
        | the agent failed           |
      And the new copy has no worktrees, and only the branch "main"

    Scenario: Its branch was pushed, so a retry goes on from that, and its agent is told
      Given work whose agent is on the step "Implement"
      And its agent committed "Pin the limit" on the branch of the work
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      When the human says that the new copy is the one they had
      Then it failed for this reason, with the worktree and the branch that it had:
        | Its worktree is gone: {worktree}.                                 |
        | Retry makes it anew from the branch {branch}, as that was pushed. |
      When the human retries the work
      Then the work is on the step "Implement" of the stage "Develop", in cycle 1
      And its agent is working
      And its worktree is the only one of the new copy
      And the last commit in its worktree is "Pin the limit", on the branch that it had
      And the last thing its agent was told contains each of these:
        | Your worktree was made anew |

    Scenario: Work that no agent has begun starts when its turn comes, on a branch that is made now
      Given there is room for 1 agent at once
      And every branch of quietloop/switchyard was pushed
      And an agent at work on "Rate-limit the events API"
      And work "CSV export for the delivery log" that waits in the queue
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      When the human says that the new copy is the one they had
      Then the work "CSV export for the delivery log" starts by itself
      And the work is on the branch "tf/csv-export-for-the-delivery-log"
      And its worktree is the only one of the new copy

  Rule: Work at a gate waits there, with what was handed over

    Background:
      Given the settings leave the worktrees where T-Flow puts them by itself

    Scenario: It says that its worktree is gone only once an agent is needed
      Given every branch of quietloop/switchyard was pushed
      And an agent at work on "Rate-limit the events API"
      And its agent handed over "Plan written", with this summary:
        """
        Hold it to 600.
        """
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      When the human says that the new copy is the one they had
      Then the work still waits at the gate "Approve the plan", in cycle 1
      And the work needs the human
      And the handoff to judge is "Plan written"
      And its summary is still:
        """
        Hold it to 600.
        """
      When the human approves
      Then the work comes to have failed on the step "Write the tests first", and needs the human
      And it failed for this reason, with the worktree and the branch that it had:
        | Its worktree is gone: {worktree}.                                   |
        | The branch {branch} is gone too, so there is nothing to go on from. |
      And the handoff of the step "Write the plan" was approved with no note

    Scenario: Its agent can be written to, in a worktree that is made from the branch that was pushed
      Given work that waits at the gate "Approve the plan"
      And its agent committed "Pin the limit" on the branch of the work
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      And the human said that the new copy is the one they had
      When the human writes "Why Redis?" to the agent
      Then its agent has read these messages of the human:
        | Why Redis? |
      And the work still waits at the gate "Approve the plan", in cycle 1
      And its worktree is the only one of the new copy
      And the last commit in its worktree is "Pin the limit", on the branch that it had

    Scenario: At its last gate it can be marked done, since no agent is needed for that
      Given work that waits at the gate "Merge"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      And the human said that the new copy is the one they had
      When the human approves
      Then the work is now done

  Rule: A worktree outside of the repository was not deleted with it

    Scenario: Its files stay as they are, since they may be the only copy, and a retry makes another worktree
      Given work whose agent is on the step "Implement"
      And its agent wrote "Not committed yet." into the file "notes.txt" of its worktree
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      When the human says that the new copy is the one they had
      Then it failed for this reason, with the worktree and the branch that it had:
        | Its worktree is gone: {worktree}.                                                             |
        | Its files are still in {worktree}, but no longer part of a repository. They stay as they are. |
        | Retry makes it anew from the branch {branch}, as that was pushed.                             |
      When the human retries the work
      Then its agent is working
      And the work has another worktree than it had
      And the file "notes.txt" in the worktree that it had still says "Not committed yet."
