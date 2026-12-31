Feature: Every view of the app can be used, however wide and high its window is

  The human may give T-Flow a third of the screen, or a low strip of it. Each scenario here opens a view and then
  gives its window every one of the sizes below, one after the other.

  A control is all that can be pressed or typed in. It can be reached when the human can scroll it wholly into
  view, with nothing lying over it.

  Background:
    Given a window of each of these widths, both 800 and 480 high:
      | 390 | 600 | 800 | 960 | 1280 | 1440 | 1920 |

  Rule: The board

    Scenario: With work in every section, and every button that a row can have
      Given there is room for 2 agents at once
      And work "At a gate" that waits at the gate "Approve the plan"
      And work "At a step of the human's own" that waits at the gate "Merge"
      And work "Bump Node to 22" that was finished
      And work "Failed" whose agent failed with "API error 529: overloaded. Gave up after 5 retries."
      And work "Paused" whose agent is paused
      And an agent at work on "Asking"
      And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
      And an agent at work on "At work"
      And work "Queued" that waits in the queue
      And the human is on the board
      When the human unfolds "Done today"
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Before there is any work
      When the human opens the board
      Then the board is open, and says "The line is clear."
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Before there are any flows
      Given there are no flows yet
      When the human opens the board
      Then the board is open, and says "No flows yet."
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Under the banner that says what T-Flow took up again
      Given an agent at work on "CSV export for the delivery log"
      And T-Flow was killed, and started again
      When the human opens the board
      Then the app has the banner "Restored"
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Under the banner that says that the link to T-Flow is lost
      Given an agent at work on "CSV export for the delivery log"
      And the human is on the board
      When T-Flow stops
      Then the app has the banner "Link lost"
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

  Rule: The page of a piece of work

    Scenario: At a gate, with what the agent handed over
      Given work whose agent is on the step "Write the plan"
      And its agent handed over "Plan: a bucket per API key", with the pull requests 441 to 446 of quietloop/switchyard
      When the human opens the page of the work
      Then the tab "Handoff" is open
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: While the human asks for changes
      Given work whose agent is on the step "Write the plan"
      And its agent handed over "Plan: a bucket per API key", with the pull requests 441 to 446 of quietloop/switchyard
      And the human is on the page of the work
      When the human presses "Request changes" under the handoff
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: At a step that is the human's alone
      Given work whose agent is on the step "Run the code-review agent"
      And its agent handed over "Reviewed", with the pull requests 441 to 446 of quietloop/switchyard
      And the work came to the gate "Merge"
      When the human opens the page of the work
      Then the tab "Handoff" is open
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: With an agent at work, its todo list, and a message that waits for it
      Given work whose agent is on the step "Implement"
      And its agent wrote this todo list:
        | item                           | state   |
        | Add the replay_of column       | done    |
        | Cap a replay at 500 deliveries | current |
        | Update the OpenAPI spec        | pending |
      And that agent is running the command "pnpm vitest run src/dlq"
      And the human wrote "Run only the replay tests." to the agent, which cannot read it yet
      And the human is on the page of the work
      When the human opens the todo list
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: With a question of the agent's
      Given work whose agent is on the step "Implement"
      And its agent asks "Which of the plans get a limit of their own, and which share one?", with these answers:
        | Each its own                                     |
        | All share one                                    |
        | Only the paid ones, and the free ones share what is left |
      When the human opens the page of the work
      Then the session has the card of the question "Which of the plans get a limit of their own, and which share one?"
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: With a command that the agent asks to be allowed
      Given work whose agent is on the step "Implement"
      And its agent asks to be allowed "Bash rm -r /Users/dev/code/quietloop/switchyard/packages/server/test/fixtures/deliveries/dead-letters", with these answers:
        | Allow once           |
        | Allow for this work  |
        | Refuse               |
      When the human opens the page of the work
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario Outline: With the tab "<tab>" open
      Given work whose agent is on the step "Write the plan"
      And the human attached the file "vitest-dlq.log"
      And the human attached the file "degraded-badge-sketch.png"
      And its agent handed over "Plan: a bucket per API key", with the pull requests 441 to 446 of quietloop/switchyard
      And the human asked for changes with the note "Use a token bucket."
      When the human opens the tab "<tab>" of the work
      Then the tab "<tab>" is open
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

      Examples:
        | tab         |
        | Handoff     |
        | Attachments |
        | Details     |
        | History     |

    Scenario: Where there is no such work
      When the human opens the page of work that does not exist
      Then the page has the heading "No such work"
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

  Rule: The Flows view

    Scenario: With a flow of five stages, one of three and one of seven
      When the human opens the Flows view
      Then the Flows view has these flows, in this order:
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: With a flows file that is not valid
      Given the human saved this as the flows file, and it is not valid:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
      When the human opens the Flows view
      Then the Flows view tells of a problem, in these words:
        | ~/.t-flow/flows.yaml is not valid |
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words
