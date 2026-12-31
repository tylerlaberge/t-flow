Feature: What a small window has no room to say is still to be had

  In a narrow window words of the top bar give way to marks, and the timeline of a piece of work shows its steps
  without their names. In a low one the summary of a handoff has the room that other things have in a high one.

  Rule: In the top bar every button is there, by its name

    A mark says nothing to a human who has the page read out, so each keeps the name that it has in a wide window.

    Scenario Outline: In a window <wide> wide
      Given a window that is <wide> wide and 800 high
      And work "Bump Node to 22" whose agent is paused
      And an agent at work on "CSV export for the delivery log"
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      When the human opens the board
      Then each of these buttons is wholly in view:
        | Resume all |
        | Pause all  |
        | Add work   |
      And the pill in the top bar is wholly in view, and is read out as "1 needs you"
      And the top bar has the link "Board"
      And the top bar has the link "Flows"

      Examples:
        | wide |
        | 600  |
        | 390  |

    Scenario: The mark that a repository is not trusted yet
      Given a window that is 390 wide and 800 high
      And quietloop/ledger is on the board too, and not trusted yet
      And the human has the board open, with T-Flow opened in "ledger"
      When the human leaves the question of trust for later
      Then each of these buttons is wholly in view:
        | Not trusted yet |
        | Add work        |

  Rule: Where the timeline of the page has no names, the head of the page names the step that the work is at

    Scenario Outline: In a window <wide> wide
      Given a window that is <wide> wide and 800 high
      And work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the head of the page names the step "Plan · Approve the plan"
      And the timeline says of the step "Approve the plan": "Waiting"
      And the page does not scroll sideways

      Examples:
        | wide |
        | 600  |
        | 390  |

  Rule: In a low window the page of a piece of work leaves more to its tabs and its buttons

    Scenario: The links and the branch are in the details alone, until the window is higher again
      Given a window that is 1280 wide and 480 high
      And work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And the work came to the step "Write the tests first"
      And its agent handed over "Tests", with the pull requests 441 to 442 of quietloop/switchyard
      When the human opens the details of the work
      Then the head of the page has no links
      And the head of the page does not show the branch
      And its details list these links:
        | PR #441 GitHub |
        | PR #442 GitHub |
      And the details have these facts:
        | Branch | tf/rate-limit-the-events-api |
      When the human makes the window 1280 wide and 800 high
      Then the head of the page has these links:
        | PR #441 |
        | PR #442 |
      And the head of the page shows the branch "tf/rate-limit-the-events-api"

    Scenario: Where a decision leads is said by its button, when pointed at
      Given a window that is 1280 wide and 480 high
      And work that waits at the gate "Approve the plan"
      When the human opens the page of the work
      Then the button "Approve" under the handoff, when pointed at, says "Starts TDD · Write the tests first."
      And the button "Request changes" under the handoff, when pointed at, says "Returns to Plan, as cycle 2."
