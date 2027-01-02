Feature: Long names and many things at once put nothing out of reach, at any size of the window

  A title, a branch and a path may be of any length, and a flow may have any number of stages. Each scenario here
  gives the window every one of the sizes below, one after the other.

  A control is all that can be pressed or typed in. It can be reached when the human can scroll it wholly into
  view, with nothing lying over it.

  Background:
    Given a window of each of these widths, both 800 and 480 high:
      | 390 | 600 | 800 | 960 | 1280 | 1440 | 1920 |

  Rule: A flow of twelve stages, and work with a title of 137 characters

    The stages are called "Performance verification 1" and so on, and their steps "Run the load profile 1" and
    "Approve the load profile 1". The title makes a long branch, too.

    Background:
      Given the flow "Twelve stages" of 12 stages, each with a step of the agent's and then a gate
      And the work "Hold the events API to a limit for each key and for each plan, count what is over it and tell the customer how much is left in every answer" on the flow "Twelve stages"
      And the work came to the step "Run the load profile 7"

    Scenario: On the board
      When the human opens the board
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: While its agent works
      When the human opens the page of the work
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: At a gate, with 40 links of long names, and a path in the summary that has no spaces to break at
      Given its agent handed over the summary "It goes in `packages/server/src/limits/each-key-and-each-plan/counts-what-is-over-it-and-tells-the-customer-how-much-is-left/guard.ts`.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
      When the human opens the page of the work
      Then at each size every control of the page can be reached
      And at each size the buttons "Request changes" and "Approve" under the handoff are wholly in view
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: In the details, with 40 links
      Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
      When the human opens the details of the work
      Then the tab "Details" is open
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: On the Flows view
      When the human opens the Flows view
      Then at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: In the Add work form
      Given the human is on the board
      When the human presses "Add work"
      Then at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

  Rule: A flow of twelve stages that has a long name itself, and work on it that is finished or not

    Background:
      Given the flow "Performance verification of every service that answers a customer" of 12 stages, each with a step of the agent's and then a gate
      And the work "Fix timezone drift" on the flow "Performance verification of every service that answers a customer"
      And the work was finished
      And the work "Bump Node to 22" on the flow "Performance verification of every service that answers a customer"
      And the work came to the step "Run the load profile 7"

    Scenario: On the board
      Given the human is on the board
      When the human unfolds "Done today"
      Then at each size the flow on each of these rows can be scrolled wholly into view:
        | Bump Node to 22    |
        | Fix timezone drift |
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario Outline: On the page of <work>
      When the human opens the page of "<title>"
      Then at each size the flow "Performance verification of every service that answers a customer" in the head of the page is wholly in view
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

      Examples:
        | work            | title              |
        | unfinished work | Bump Node to 22    |
        | finished work   | Fix timezone drift |

  Rule: Everything that the top bar and the status bar can hold

    Scenario: All of it at once
      Given the settings give agents the permissions "bypass", and whoever starts T-Flow allows it
      And only 1 command that begins with "check all" may run at once
      And there is room for 2 agents at once
      And work "Bump Node to 22" whose agent is paused
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And an agent runs "check all unit", and another waits to run "check all types"
      And work "CSV export for the delivery log" that waits in the queue
      And Claude said that 28% of the 5-hour limit is used, and 40% of the weekly one
      And quietloop/ledger is on the board too, and not trusted yet
      And the human has the board open, with T-Flow opened in "ledger"
      When the human leaves the question of trust for later
      Then each of these buttons is wholly in view:
        | Not trusted yet |
        | Resume all      |
        | Pause all       |
        | 1 needs you     |
        | Add work        |
      And the status bar says "permissions bypass"
      And the status bar says of heavy commands "heavy 1/1 · 1 waiting"
      And both limits are wholly in view
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: All of it at once, and errors too
      Given the settings give agents the permissions "bypass", and whoever starts T-Flow allows it
      And only 1 command that begins with "check all" may run at once
      And there is room for 2 agents at once
      And the human discarded the work "Drop the old log", and T-Flow failed to delete its files
      And work "Bump Node to 22" whose agent is paused
      And an agent runs "check all unit", and another waits to run "check all types"
      And Claude said that 28% of the 5-hour limit is used, and 40% of the weekly one
      When the human opens the board
      Then the status bar says "1 error" in the amber of the human
      And the status bar says "permissions bypass"
      And the status bar says of heavy commands "heavy 1/1 · 1 waiting"
      And both limits are wholly in view
      And at each size every control of the page can be reached
      And at each size the count of errors is wholly in view
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words
