Feature: The human turns to a piece of work from its row on the board

  Scenario: The title of a row opens the page of its work
    Given an agent at work on "Rate-limit the events API"
    And the human is on the board
    When the human presses the title of the row "Rate-limit the events API"
    Then the page of the work is open

  Rule: At the end of a row are the buttons for what the human can do about it, and no other

    Scenario: What can be done depends on how the work stands
      Given there is room for 2 agents at once
      And work "At a gate" that waits at the gate "Approve the plan"
      And work "At a step of the human's own" that waits at the gate "Merge"
      And work "Failed" whose agent failed with "API error 529: overloaded."
      And work "Paused" whose agent is paused
      And an agent at work on "Asking"
      And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
      And an agent at work on "At work"
      And work "Queued" that waits in the queue
      When the human opens the board
      Then the rows have these buttons, and no other:
        | title                        | buttons                            |
        | At a gate                    | Review                             |
        | At a step of the human's own | Mark done                          |
        | Failed                       | Retry                              |
        | Asking                       | Answer, Pause the agent            |
        | Paused                       | Resume                             |
        | At work                      | Message the agent, Pause the agent |
        | Queued                       | Start now, Pause the work          |

  Rule: Some lead to the work

    Scenario: "Review" leads to what the agent handed over
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the human is on the board
      When the human follows the link "Review" on the row "Rate-limit the events API"
      Then the page of the work is open
      And the tab "Handoff" is open

    Scenario: "Message the agent" leads to where the human can write to it
      Given an agent at work on "Rate-limit the events API"
      And the human is on the board
      When the human presses "Message the agent" on the row "Rate-limit the events API"
      Then the page of the work is open
      And the box is called "Message the agent", and says "Message the agent. It is working, so your message will queue."

  Rule: Others act at once, and the human stays on the board

    Scenario: "Retry" has a failed agent try again
      Given work "Rate-limit the events API" whose agent failed with "API error 529: overloaded."
      And the human is on the board
      When the human presses "Retry" on the row "Rate-limit the events API"
      Then "In flight" has the row "Rate-limit the events API", which says "Agent"

    Scenario: "Resume" sets a paused agent going again
      Given work "Rate-limit the events API" whose agent is paused
      And the human is on the board
      When the human presses "Resume" on the row "Rate-limit the events API"
      Then "In flight" has the row "Rate-limit the events API", which says "Agent"

    Scenario: "Start now" starts queued work beyond the limit
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API"
      And work "Endpoint settings: validate the URL" that waits in the queue
      And the human is on the board
      When the human presses "Start now" on the row "Endpoint settings: validate the URL"
      Then "In flight" has the row "Endpoint settings: validate the URL", which says "Agent"
      And the top bar counts "2/1" agents
