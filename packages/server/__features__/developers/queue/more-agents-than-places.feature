Feature: Where more agents were at work than there may be, they go on one after the other

  That is so when the human lowers the limit, or when the work of several repositories comes together. Here
  two agents were at work, on "Rate-limit the events API" first, and then there is room for one.

  Background:
    Given there is room for 2 agents at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"

  Scenario: The older work goes on, and the other waits in the queue
    When the human left room for only 1 agent at once, and T-Flow restarted
    Then the work "Rate-limit the events API" is now working
    And the work "CSV export for the delivery log" is number 1 in the queue
    And 1 agent runs
    And the work says that it was taken up again after a restart
    And the last marks in the session are:
      | mark             |
      | server-restarted |

  Scenario: In its turn it goes on as after any restart
    Given the human left room for only 1 agent at once, and T-Flow restarted
    When the human pauses the work "Rate-limit the events API"
    Then the work is now working
    And the last thing its agent was told contains each of these:
      | The T-Flow server restarted while you were working |
      | Your step now: Plan · Write the plan               |

  Scenario: An agent that waited for a limit of the plan queues too, and is told of the limit in its turn
    Given that agent reached the 5-hour limit, which resets in 3 hours
    And the human left room for only 1 agent at once, and T-Flow restarted
    And the work is now queued
    And the work says that this is happening now: "Starts when your 5-hour Claude limit resets."
    When the agent of "Rate-limit the events API" gets an answer from Claude again, and the human pauses it
    Then the work is now working
    And the last thing its agent was told contains each of these:
      | You were stopped because a Claude limit of the human’s plan was reached. |
      | Carry on with "Write the plan"                                           |

  Scenario: Work that had a place beyond the limit once, and has one within it now, queues as any other
    Given work "Bump Node to 22" that waits in the queue
    And the human started the work now
    And the human paused the work
    And the human paused the work "Rate-limit the events API"
    And the human resumed the work
    And the work is now working
    When the human left room for only 1 agent at once, and T-Flow restarted
    Then the work "CSV export for the delivery log" is now working
    And the work "Bump Node to 22" is number 1 in the queue
    And 1 agent runs

  Rule: A question stays in front of the human, and what they say to it waits for a place

    Background:
      Given the agent of "Rate-limit the events API" asked a question
      And that agent asks "Per key or per project?", to be answered with "Per key" or "Per project"
      And the human left room for only 1 agent at once, and T-Flow restarted

    Scenario: Both questions are still open
      Then the work "Rate-limit the events API" is now asking
      And its agent still asks "Per key or per project?"

    Scenario: An answer waits with the work in the queue
      When the human answers with the option "Per key"
      Then the work is now queued
      And the session has the answer "Per key" to it
      And 1 agent runs
      And its agent does nothing any more

    Scenario: The question is answered by then: it takes no second answer
      Given the human answered with the option "Per key"
      When the human answers with the option "Per project"
      Then the request is refused with status 409 and the code "no_question"
      And the session has the answer "Per key" to it

    Scenario: The answer reaches the agent when its turn comes
      Given the human answered with the option "Per key"
      When the human pauses the work "Rate-limit the events API"
      Then the work is now working
      And no question is open
      And its agent goes on

  Rule: What the human writes to an agent that had stopped waits for a place too

    Background:
      Given the agent of "Rate-limit the events API" asked a question
      And that agent said "One request per letter, or one for all?", and stopped
      And the human left room for only 1 agent at once, and T-Flow restarted

    Scenario: The message is not read yet, and the work queues with it
      When the human writes "One for all." to the agent
      Then the work is now queued
      And the message "One for all." waits to be read
      And its agent has read no message

    Scenario: Its agent reads it when its turn comes, and goes on with it
      Given the human wrote "One for all." to the agent, which cannot read it yet
      When the human pauses the work "Rate-limit the events API"
      Then the work is now working
      And its agent has read these messages of the human:
        | One for all. |
      And no message waits to be read
      And its agent goes on
