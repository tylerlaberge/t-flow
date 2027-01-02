Feature: What went wrong leaves the buttons beside it in sight, however wide and high the window is

  An error may be long, and its details are longer. Where the human writes to an agent or decides, it scrolls by
  itself: what they need to go on stays where it was.

  Background:
    Given a window of each of these widths, both 600 and 480 high:
      | 390 | 600 | 700 | 800 | 960 | 1280 |

  Rule: Under the session, with the details in view

    Background:
      Given an agent at work on "Bump Node to 22"
      And the human is on the page of the work

    Scenario Outline: A message that could not be sent, for a reason of <how many characters>
      Given T-Flow fails from now on with <how many characters>
      And the human tries to send "Use the LTS." from the box
      When the human presses "Details" beside what went wrong
      Then at each size these buttons under that box are wholly in view: "Attach a file", "Interrupt", "Pause", "Queue"
      And at each size the first line of what went wrong can be read
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

      Examples:
        | how many characters |
        | 40 characters       |
        | 500 characters      |
        | 2000 characters     |

    Scenario: The same under a message of nine lines
      Given T-Flow fails from now on with 500 characters
      And the human types a message of 9 lines in the box
      And the human presses "Queue" under the box
      When the human presses "Details" beside what went wrong
      Then at each size these buttons under that box are wholly in view: "Attach a file", "Interrupt", "Pause", "Queue"
      And at each size the first line of what went wrong can be read
      And at each size every control of the page can be reached

  Rule: At a gate, with the details in view

    Scenario Outline: A decision that could not be taken, for a reason of <how many characters>
      Given work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      And T-Flow fails from now on with <how many characters>
      And the human presses "Approve" under the handoff
      When the human presses "Details" beside what went wrong
      Then at each size the buttons "Request changes" and "Approve" under the handoff are wholly in view
      And at each size the first line of what went wrong can be read
      And at each size every control of the page can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

      Examples:
        | how many characters |
        | 40 characters       |
        | 2000 characters     |

    Scenario: A step that is the human's alone
      Given work that waits at the gate "Merge"
      And the human is on the page of the work
      And T-Flow fails from now on with 2000 characters
      And the human presses "Mark as done" under the handoff
      When the human presses "Details" beside what went wrong
      Then at each size the button "Mark as done" under the handoff is wholly in view
      And at each size the first line of what went wrong can be read
      And at each size every control of the page can be reached
