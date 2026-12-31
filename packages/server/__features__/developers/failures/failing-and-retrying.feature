Feature: Work whose agent stopped with an error has failed, until the human retries it

  Scenario: The work says the error, needs the human, and gives up its place
    Given work whose agent is on the step "Write the plan"
    When that agent fails with "API error 529: overloaded."
    Then the work failed with "API error 529: overloaded."
    And the work needs the human
    And 0 agents run

  Scenario: Once it is retried, its agent is told the error, and carries on with its step
    Given work "Rate-limit the events API" whose agent failed with "API error 529: overloaded."
    When the human retries the work
    Then the work is now working
    And the work says nothing of a failure any more
    And the last thing its agent was told contains each of these:
      | Your last run stopped with an error: API error 529: overloaded. |
      | Carry on with "Write the plan"                                  |

  Scenario: Its session tells of both
    Given work "Rate-limit the events API" whose agent failed with "API error 529: overloaded."
    When the human retries the work
    Then the last marks in the session are:
      | mark    | note                       |
      | failed  | API error 529: overloaded. |
      | retried |                            |

  Scenario: The command that its agent failed in is over: retried work does not wait for it
    Given work whose agent is on the step "Write the plan"
    And that agent is running the command "pnpm test"
    And that agent fails with "API error 529: overloaded."
    And the human retried the work
    When the human writes "Mind the changelog." to the agent
    Then the work is now working
    And the work says nothing of the command "pnpm test"
    And that message was read at once

  Scenario: Only failed work can be retried
    Given work whose agent is on the step "Write the plan"
    When the human retries the work
    Then the request is refused with status 409 and the code "not_failed"
    And its agent is working

  Scenario: Work whose worktree is gone after a restart has failed, and no agent is set to work elsewhere
    Given work whose agent is on the step "Write the plan"
    And that agent is running the command "pnpm test"
    When T-Flow restarts, and the worktree of the work was deleted meanwhile
    Then the work failed, since its worktree is gone
    And the work says nothing of the command "pnpm test"
    And 0 agents run
    And its agent was told 1 thing in all
