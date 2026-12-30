Feature: At a gate, no number of links puts the decision or the summary out of reach

  Every link that the agent handed over stands over its summary. They take as many lines as they need. Where that
  would leave too little room for the rest, they scroll by themselves. So it is too once the human has decided,
  where the handoff stays to be read.

  Background:
    Given a window that is 1440 wide and 800 high
    And work whose agent is on the step "Write the plan"

  Scenario Outline: With <how many> of long names, the buttons and the summary are in view however wide the window is
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to <last> of quietloop/switchyard, each under a name of 70 characters
    When the human opens the page of the work
    Then the handoff has a link to each of the pull requests 441 to <last>, and no other
    And at the widths "960, 1280, 1440, 1920" the button "Approve" under the handoff is wholly in view
    And at the widths "960, 1280, 1440, 1920" the button "Request changes" under the handoff is wholly in view
    And at the widths "960, 1280, 1440, 1920" the summary is wholly in view

    Examples:
      | how many | last |
      | 4 links  | 444  |
      | 14 links | 454  |
      | 40 links | 480  |

  Scenario: With 40 links, the buttons of a request for changes are in view too
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
    And the human is on the page of the work
    When the human presses "Request changes" under the handoff
    Then at the widths "960, 1280, 1440, 1920" the button "Cancel" under the handoff is wholly in view
    And at the widths "960, 1280, 1440, 1920" the button "Send back to Plan" under the handoff is wholly in view

  Scenario: A name that is wider than the tab is cut short, and its link stays wholly in view
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 442 of quietloop/switchyard, each under a name of 200 characters
    When the human opens the page of the work
    Then at the widths "960, 1280, 1440, 1920" each of the 2 links of the open tab is wholly in view

  Scenario: The mouse wheel brings the last of 40 into view, and the rest stays in view
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
    And the human is on the page of the work
    When the human turns the mouse wheel over the links of the open tab, to their end
    Then the last link of the open tab is wholly in view
    And the button "Approve" under the handoff is wholly in view
    And the summary is wholly in view

  Scenario: The Tab key brings each of 40 into view, and the rest stays in view
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
    And the human is on the page of the work
    When the human goes from the first link of the open tab to the last with the Tab key
    Then each of those 40 links was wholly in view while it had the focus, with the ring around it
    And the button "Approve" under the handoff is wholly in view
    And the summary is wholly in view

  Scenario: The last of 40 opens
    Given an empty page stands in for each page of github.com
    And its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
    And the human is on the page of the work
    And the human turned the mouse wheel over the links of the open tab, to their end
    And the last link of the open tab is wholly in view
    When the human presses the last link of the open tab
    Then "https://github.com/quietloop/switchyard/pull/480" is open in a tab of its own, beside the app

  Scenario: What became of the decision is in view
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
    And the human is on the page of the work
    When the human presses "Approve" under the handoff
    Then the human is told of the decision: "Approved. The agent is starting TDD · Write the tests first."
    And at the widths "960, 1280, 1440, 1920" what the human is told of the decision is wholly in view

  Scenario: The summary of the last handoff is in view
    Given its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
    And the human approved
    When the human opens the tab "Handoff" of the work
    Then at the widths "960, 1280, 1440, 1920" the summary is wholly in view
