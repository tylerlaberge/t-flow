Feature: After a crash T-Flow says what it took over, and the queue goes on as it was

  Scenario: It says how many agents it resumed, how many wait for the human, and how many gates are open
    Given work that waits at the gate "Approve the plan"
    And work whose agent is on the step "Implement"
    And work whose agent is on the step "Implement"
    And that agent is running the command "pnpm vitest run"
    When T-Flow is killed, and starts again
    Then T-Flow says that it resumed 1 agent, that 1 waits for the human, and that 1 gate is open

  Scenario: It says nothing of that on a first start
    When the human adds work described as "Rate-limit the events API"
    Then T-Flow does not say that it took over any work

  Scenario: It says nothing of that when there was no work
    Given there is no work on the board
    When T-Flow is killed, and starts again
    Then T-Flow does not say that it took over any work

  Scenario: Work that was finished stays finished
    Given work "Bump Node to 22" that is done
    When T-Flow is killed, and starts again
    Then the work is now done

  Scenario: Agents that were at work come back before queued work starts, which keeps its order
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API"
    And work "CSV export for the delivery log" that waits in the queue
    And work "Endpoint settings: validate the URL" that waits in the queue
    When T-Flow is killed, and starts again
    Then all work stands like this:
      | work                                | state   | place in the queue |
      | Rate-limit the events API           | working |                    |
      | CSV export for the delivery log     | queued  | 1                  |
      | Endpoint settings: validate the URL | queued  | 2                  |
