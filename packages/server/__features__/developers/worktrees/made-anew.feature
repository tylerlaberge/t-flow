Feature: A worktree that is gone is made anew once the human says so

  Somebody may delete the worktree of a piece of work, while T-Flow is stopped or while it runs. Nothing is started
  over by itself then. The work says what is gone, and with Retry the human has the worktree made anew from the
  branch of the work.

  Scenario: The work stops with what is gone, and Retry makes its worktree anew with what was committed
    Given work whose agent is on the step "Implement"
    And its agent committed "Pin the limit" on the branch of the work
    When T-Flow restarts, and the worktree of the work was deleted meanwhile
    Then the work comes to have failed on the step "Implement", and needs the human
    And it failed for this reason, where {worktree} and {branch} are its own:
      | Its worktree is gone: {worktree}.                                            |
      | Retry makes it anew from the branch {branch}, with what was committed there. |
    When the human retries the work
    Then the work is now working
    And the last commit in its worktree is "Pin the limit", with the branch of the work checked out

  Scenario: It is made from the branch of the work, though its agent had another one checked out
    Given work whose agent is on the step "Implement"
    And its agent committed "Pin the limit" on the branch of the work
    And its agent made the branch "try-it", and has it checked out in its worktree
    And T-Flow restarts, and the worktree of the work was deleted meanwhile
    When the human retries the work
    Then the work is now working
    And the work says nothing of a failure any more
    And the last commit in its worktree is "Pin the limit", with the branch of the work checked out

  Scenario: Two clicks on Retry at the same moment make one worktree, and set the agent going once
    Given work whose agent is on the step "Implement"
    And T-Flow restarts, and the worktree of the work was deleted meanwhile
    And T-Flow says that it could take up no agent, and that 1 was lost
    When the human retries the work twice at the same moment
    Then one of the two is taken, and the other is refused
    And the work is now working
    And its worktree is the only one that git knows of
    And its agent was told just once that its worktree was made anew

  Rule: Work whose worktree or branch is gone keeps its claim on both

    Scenario: New work with the same title gets a branch of its own, so that the other can still go on from its
      Given work "Rate-limit the events API" whose agent is on the step "Implement"
      And T-Flow was stopped, its worktree was removed, its branch was renamed to "kept-elsewhere", and T-Flow was started
      When the human adds other work, "Rate-limit the events API" too
      Then the other work is on the branch "tf/rate-limit-the-events-api-2", in a worktree of its own
      When the human retries the first of the two
      Then the first of the two has failed, and says "The branch tf/rate-limit-the-events-api is gone too, so there is nothing to go on from."
      When the branch "kept-elsewhere" is renamed to "tf/rate-limit-the-events-api" again, and the human retries the first of the two
      Then the first of the two is working, in the worktree that it had

    Scenario: The human discards it, and that takes no other worktree along
      Given work "Fix the log" on the branch "fix/delivery-log", whose agent is on the step "Implement"
      And T-Flow restarts, and the worktree of the work was deleted meanwhile
      And work "CSV export" on the branch "fix-delivery/log", whose worktree would have the same name
      Then the worktree of "CSV export" is in another place than that of "Fix the log" was
      When the human discards the work "Fix the log"
      Then the worktree of "CSV export" is there, and is the only one that git knows of
