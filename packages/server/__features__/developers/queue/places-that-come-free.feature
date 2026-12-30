Feature: A place that comes free goes to the work that waited, and is never taken twice

  Background:
    Given there is room for 1 agent at once

  Scenario: An answer to work that the human paused takes no place from the work that has it by now
    Given an agent at work on "Encrypt the signing secrets"
    And that agent asks "Which key?", to be answered with "KMS" or "Vault"
    And all agents are paused
    And an agent at work on "CSV export for the delivery log"
    When the human answers "KMS" to the agent of "Encrypt the signing secrets"
    Then all work stands like this:
      | work                            | state   |
      | Encrypt the signing secrets     | paused  |
      | CSV export for the delivery log | working |
    And 1 agent runs

  Scenario: Once resumed, that work queues with its answer
    Given an agent at work on "Encrypt the signing secrets"
    And that agent asks "Which key?", to be answered with "KMS" or "Vault"
    And all agents are paused
    And the human answered with the option "KMS"
    And an agent at work on "CSV export for the delivery log"
    When the human resumes the work "Encrypt the signing secrets"
    Then all work stands like this:
      | work                            | state   | place in the queue |
      | Encrypt the signing secrets     | queued  | 1                  |
      | CSV export for the delivery log | working |                    |

  Scenario: It goes on with the answer when its turn comes
    Given an agent at work on "Encrypt the signing secrets"
    And that agent asks "Which key?", to be answered with "KMS" or "Vault"
    And all agents are paused
    And the human answered with the option "KMS"
    And an agent at work on "CSV export for the delivery log"
    And the human resumed the work "Encrypt the signing secrets"
    When the agent of "CSV export for the delivery log" hands over "Exported"
    Then the work "Encrypt the signing secrets" starts by itself
    And the agent of "Encrypt the signing secrets" goes on

  Scenario: A place is free too once the repository of the work that had it has gone
    Given quietloop/ledger is on the board too
    And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
    And work "CSV export for the delivery log" that waits in the queue
    When the folder of quietloop/ledger was deleted, and T-Flow has seen that
    Then the work "CSV export for the delivery log" starts by itself
    And all work stands like this:
      | work                                    | state   |
      | Round half to even in the trial balance | working |
      | CSV export for the delivery log         | working |
    And 1 agent runs
