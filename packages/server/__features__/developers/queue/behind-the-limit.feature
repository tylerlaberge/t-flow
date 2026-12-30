Feature: Work beyond the limit on agents waits in its order

  Two agents may work at once here, and both are busy. An agent has its place while it works, and while it
  waits for an answer.

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And work "Endpoint settings: validate the URL" that waits in the queue

  Scenario: It waits on its first step, says what it waits for, and needs nothing of the human
    Then the work "Endpoint settings: validate the URL" is number 1 in the queue
    And the work is on the step "Write the plan" of the stage "Plan", in cycle 1
    And the work says that this is happening now: "Starts when an agent is free. 2 of 2 are running."
    And it needs nothing of the human
    And 2 of 2 agents run, and 1 piece of work waits in the queue
    And the steps of the work stand like this:
      | step                      | state       |
      | Write the plan            | queued      |
      | Approve the plan          | not-started |
      | Write the tests first     | not-started |
      | Review the tests          | not-started |
      | Implement                 | not-started |
      | Run the code-review agent | not-started |
      | Approve the code          | not-started |
      | Merge                     | not-started |

  Scenario: Work that is added later waits behind it
    When the human adds work described as "Bump Node to 22"
    Then all work stands like this:
      | work                                | state   | place in the queue |
      | Rate-limit the events API           | working |                    |
      | CSV export for the delivery log     | working |                    |
      | Endpoint settings: validate the URL | queued  | 1                  |
      | Bump Node to 22                     | queued  | 2                  |

  Rule: The first in the queue starts when a place comes free, and is told its step

    Background:
      Given work "Bump Node to 22" that waits in the queue

    Scenario Outline: A place comes free since <why>
      When <what happens>
      Then the work "Endpoint settings: validate the URL" is now working
      And the last thing the agent of "Endpoint settings: validate the URL" was told contains "Your step now: Plan · Write the plan"
      And the work "Bump Node to 22" is number 1 in the queue
      And 2 of 2 agents run, and 1 piece of work waits in the queue

      Examples:
        | why                       | what happens                                                       |
        | an agent reached a gate   | the agent of "Rate-limit the events API" hands over "Plan written" |
        | the human paused an agent | the human pauses the work "Rate-limit the events API"              |
        | the human discarded work  | the human discards the work "Rate-limit the events API"            |
        | an agent failed           | the agent of "Rate-limit the events API" fails                     |

    Scenario: None comes free when an agent asks: it keeps its place while it waits for the answer
      When the agent of "Rate-limit the events API" asks a question
      Then the work "Endpoint settings: validate the URL" is number 1 in the queue
      And 2 of 2 agents run, and 2 pieces of work wait in the queue
