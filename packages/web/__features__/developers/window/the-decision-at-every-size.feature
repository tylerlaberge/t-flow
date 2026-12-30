Feature: At a gate the decision is always in sight, and what is decided about can be read

  Each scenario here gives the window every one of the sizes below, one after the other. The decision is in sight
  without scrolling at each of them. What the agent handed over scrolls, and has room to be read.

  Background:
    Given a window of each of these widths, both 800 and 480 high:
      | 390 | 600 | 800 | 960 | 1280 | 1440 | 1920 |

  Rule: The buttons are in sight, however much was handed over

    Scenario Outline: At a gate, with <how many links>
      Given work whose agent is on the step "Write the plan"
      And its agent handed over the summary "One part for each plan.", with the pull requests 441 to <last> of quietloop/switchyard, each under a name of 70 characters
      When the human opens the page of the work
      Then at each size the buttons "Request changes" and "Approve" under the handoff are wholly in view

      Examples:
        | how many links | last |
        | 1 link         | 441  |
        | 40 links       | 480  |

    Scenario: While the human asks for changes
      Given work whose agent is on the step "Write the plan"
      And its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
      And the human is on the page of the work
      When the human presses "Request changes" under the handoff
      Then at each size the buttons "Cancel" and "Send back to Plan" under the handoff are wholly in view

    Scenario: On a step that is the human's alone, with 40 pull requests
      Given work whose agent is on the step "Run the code-review agent"
      And its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
      And the work came to the gate "Merge"
      When the human opens the page of the work
      Then at each size the button "Mark as done" under the handoff is wholly in view

    Scenario: What became of the decision is in sight, too
      Given work that waits at the gate "Approve the plan"
      And the human is on the page of the work
      When the human presses "Approve" under the handoff
      Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
      And at each size what the human is told of the decision is wholly in view

  Rule: A summary that is longer than the window is high can be read to its end

    Scenario: The mouse wheel goes through it
      Given work whose agent is on the step "Write the plan"
      And its agent handed over "Plan", with a summary of 60 paragraphs, the last of them "The last line of the plan."
      When the human opens the page of the work
      Then at each size the mouse wheel brings "The last line of the plan." into view, the last line of the summary, with 5 lines or more to read at once
      And at each size the buttons "Request changes" and "Approve" under the handoff are wholly in view
