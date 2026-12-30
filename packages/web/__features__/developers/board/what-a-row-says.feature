Feature: A row of the board says how its work stands

  A row reads from left to right: a mark for the state of the work, its title, its timeline, whose turn it is
  and at which step, a line on what happens now, and a clock. In the clocks below, {time} stands for how long
  it has been, such as 00:12.

  Scenario: Work that waits on the human says what for, and since when
    Given work "Move signing secrets" whose agent failed with "API error 529: overloaded. Gave up after 5 retries."
    And an agent at work on "Rate-limit the events API"
    And its agent handed over this:
      | title | Plan: rate-limit the events API per API key      |
      | brief | Token bucket in Redis, 5 files, 2 open questions |
    And an agent at work on "CSV export for the delivery log"
    And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
    When the human opens the board
    Then "Needs you" has these rows, from the top:
      | title                           | mark                               | whose turn | step                      | what happens now                                    | clock          |
      | Move signing secrets            | Failed                             | Failed     | Write the plan            | API error 529: overloaded. Gave up after 5 retries. | {time} stopped |
      | Rate-limit the events API       | Waiting on you at a gate           | You        | Approve the plan          | Token bucket in Redis, 5 files, 2 open questions    | {time} waiting |
      | CSV export for the delivery log | The agent is asking you a question | You        | Question · Write the plan | Stream it, or build it in memory?                   | {time} asking  |

  Scenario: Work in flight says what its agent does, or why none does anything
    Given there is room for 1 agent at once
    And work "CSV export for the delivery log" whose agent is paused
    And an agent at work on "Dead-letter queue: filter by endpoint"
    And that agent is running the command "pnpm vitest run src/dlq"
    And work "Endpoint settings: validate the URL" that waits in the queue
    When the human opens the board
    Then "In flight" has these rows, from the top:
      | title                                 | mark          | whose turn | step           | what happens now                                      | clock          |
      | CSV export for the delivery log       | Paused by you | Paused     | Write the plan | You paused it. It holds no place until you resume it. | {time} paused  |
      | Dead-letter queue: filter by endpoint | Agent working | Agent      | Write the plan | Bash pnpm vitest run src/dlq                          | {time} in step |
      | Endpoint settings: validate the URL   | Queued        | Queued     | Write the plan | Starts when an agent is free. 1 of 1 are running.     | #1 in queue    |

  Scenario: The edge of a row is in the color of whoever has the turn
    Given an agent at work on "Dead-letter queue: filter by endpoint"
    And work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "Move signing secrets" whose agent failed with "API error 529: overloaded."
    When the human opens the board
    Then the rows have an edge in these colors:
      | title                                 | color                      |
      | Dead-letter queue: filter by endpoint | the cyan of the agents     |
      | Rate-limit the events API             | the amber of the human     |
      | Move signing secrets                  | the red of what went wrong |

  Scenario: It says which issue the work came from, if it came from one, and which flow it follows
    Given the default flow takes a link
    And work from the link "https://github.com/quietloop/switchyard/issues/412"
    And its agent gave the work the title "Rate-limit the events API"
    And the work "Bump Node to 22" on the flow "Quick fix"
    When the human opens the board
    Then the row "Rate-limit the events API" contains the words "#412"
    And the row "Rate-limit the events API" contains the words "GitHub issue"
    And the row "Bump Node to 22" contains the words "Quick fix"
    And the row "Bump Node to 22" does not contain the word "described"

  Scenario: From the second cycle on it says which cycle the work is in
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And work "CSV export for the delivery log" that waits at the gate "Approve the plan"
    And the human asked for changes with the note "Stream it."
    When the human opens the board
    Then the row "CSV export for the delivery log" is marked "Cycle 2"
    And the row "Rate-limit the events API" is marked with no cycle
