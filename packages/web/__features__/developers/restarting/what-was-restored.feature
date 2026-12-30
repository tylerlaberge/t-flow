Feature: After a restart the app says what T-Flow took up again

  A banner says "Restored", and what became of the work that was not finished. A gate stays open, and an agent
  goes on from the last step that was saved. One that was in the middle of a command waits for the human.

  Scenario: It says how much there was of each, and that nothing was lost
    Given work that waits at the gate "Approve the plan"
    And an agent at work on "CSV export for the delivery log"
    And an agent at work on "Bump Node to 22"
    And that agent is running the command "docker build -t switchyard:dev ."
    And the human is on the board
    When T-Flow is killed, and starts again
    Then the banner "Restored" says each of these:
      | The server stopped and came back. Nothing was lost.       |
      | 1 agent resumed from its last saved step.                 |
      | 1 gate is still open.                                     |
      | 1 agent waits for you: it was in the middle of a command. |

  Scenario: It is there for an app that is opened later, too
    Given work whose agent is on the step "Implement"
    And T-Flow was killed, and started again
    When the human opens the board
    Then the banner "Restored" says each of these:
      | Nothing was lost.                         |
      | 1 agent resumed from its last saved step. |

  Scenario: The first start has nothing to say
    Given work whose agent is on the step "Implement"
    When the human opens the board
    Then the board has these sections, from the top:
      | In flight | 01 |
    And the app has no banner "Restored"

  Scenario: Where a worktree is gone, it says so, and not that nothing was lost
    Given an agent at work on "CSV export for the delivery log"
    And an agent at work on "Bump Node to 22"
    And an agent at work on "Rate-limit the events API"
    And the human is on the board
    When T-Flow is killed, and starts again where these have lost their worktrees:
      | CSV export for the delivery log |
      | Bump Node to 22                 |
    Then the banner "Restored" says each of these:
      | 2 agents cannot go on: their worktrees are gone. |
      | 1 agent resumed from its last saved step.        |
    And the banner "Restored" does not say "Nothing was lost."

  Rule: The human can dismiss it

    Background:
      Given work whose agent is on the step "Implement"
      And the human is on the board
      And T-Flow was killed, and started again
      And the human pressed "Dismiss" in the banner "Restored"
      And the app has no banner "Restored"

    Scenario: It stays away when the page is loaded again
      When the human loads the page again
      Then the board has these sections, from the top:
        | In flight | 01 |
      And the app has no banner "Restored"

    Scenario: It is back when T-Flow restarts once more, since that is news
      When T-Flow is killed, and starts again
      Then the banner "Restored" says each of these:
        | Nothing was lost.                         |
        | 1 agent resumed from its last saved step. |

  Rule: Once dismissed it is no news again while T-Flow runs on

    Scenario: It stays away when the link was lost for a moment
      Given a restart after which 1 agent went on
      And the app drew the banner "Restored", and the human dismissed it
      When that app loses its link to T-Flow for a moment, and has it again
      Then it is linked, and draws no banner

  Rule: It counts one and several in their own words

    Scenario Outline: "<words>"
      Given a restart after which <what>
      When the app draws the banner "Restored"
      Then it says "<words>" there

      Examples:
        | what                                   | words                                                        |
        | 1 agent went on                        | 1 agent resumed from its last saved step.                    |
        | 2 agents went on                       | 2 agents resumed from their last saved step.                 |
        | 1 gate was open                        | 1 gate is still open.                                        |
        | 2 gates were open                      | 2 gates are still open.                                      |
        | 1 agent had been cut off in a command  | 1 agent waits for you: it was in the middle of a command.    |
        | 2 agents had been cut off in a command | 2 agents wait for you: they were in the middle of a command. |
        | 1 worktree was gone                    | 1 agent cannot go on: its worktree is gone.                  |
        | 2 worktrees were gone                  | 2 agents cannot go on: their worktrees are gone.             |
