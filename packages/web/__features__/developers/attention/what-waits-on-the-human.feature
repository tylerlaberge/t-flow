Feature: The top bar says how much waits on the human, and what

  A pill in the top bar counts it. What waits on the human is a gate, a question of an agent, or an agent that
  failed.

  Rule: The pill counts what waits

    Scenario: It counts gates, questions and failures, and nothing that the agents have
      Given there is room for 2 agents at once
      And work "At a gate" that waits at the gate "Approve the plan"
      And work "Failed" whose agent failed with "API error 529: overloaded."
      And work "Paused" whose agent is paused
      And work "Finished" that was finished
      And an agent at work on "Asking"
      And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
      And an agent at work on "At work"
      And work "Queued" that waits in the queue
      When the human opens the board
      Then the pill in the top bar says "3 need you"

    Scenario: Of one thing it says "needs"
      Given work that waits at the gate "Approve the plan"
      When the human opens the board
      Then the pill in the top bar says "1 needs you"

    Scenario: When nothing waits, it says so
      Given an agent at work on "Rate-limit the events API"
      When the human opens the board
      Then the pill in the top bar says "All clear"

    Scenario: It counts one more as soon as an agent hands over
      Given an agent at work on "Rate-limit the events API"
      And the human is on the board
      And the pill in the top bar says "All clear"
      When its agent hands over "Plan written"
      Then the pill in the top bar says "1 needs you"

    Scenario: It counts one less as soon as the human has decided
      Given work that waits at the gate "Approve the plan"
      And the human is on the board
      And the pill in the top bar says "1 needs you"
      When the work is approved
      Then the pill in the top bar says "All clear"

    Scenario Outline: It is there on <view>
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      When the human opens <view>
      Then the pill in the top bar says "1 needs you"

      Examples:
        | view                                    |
        | the Flows view                          |
        | the page of "Rate-limit the events API" |

  Rule: Pressed, it lists what waits

    Scenario: What has waited longest is first, and each line says what to do
      Given work "Flaky test on CI" whose agent failed with "API error 529: overloaded."
      And work "Retry webhook deliveries" that waits at the gate "Review the tests"
      And an agent at work on "Move signing secrets"
      And that agent asks "Fix it here?", to be answered with "Yes" or "No"
      And the human is on the board
      When the human presses the pill in the top bar
      Then a list says what waits, from the top, each with how long it has:
        | what to do              | work                     |
        | Failed · Write the plan | Flaky test on CI         |
        | Review the tests        | Retry webhook deliveries |
        | Answer a question       | Move signing secrets     |

    Scenario: Each line opens its work, where the human is needed
      Given work "Retry webhook deliveries" that waits at the gate "Review the tests"
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the human is on the board
      And the human pressed the pill in the top bar
      When the human picks "Rate-limit the events API" from the list of what waits
      Then the page of the work is open
      And the tab "Handoff" is open
      And the list of what waits is shut

    Scenario: The N key, pressed while the list is open, shuts it and opens the first of it
      Given work "Retry webhook deliveries" that waits at the gate "Review the tests"
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the human is on the board
      And the human pressed the pill in the top bar
      When the human presses the key "n"
      Then the heading of the page is "Retry webhook deliveries"
      And the list of what waits is shut
