Feature: On a step that is the human's alone, no number of pull requests puts "Mark as done" out of reach

  On such a step, as "Merge" in the flow "GitHub issue" is one, each pull and merge request of the work has a
  button that opens it, beside "Mark as done". They take as many lines as they need. Where that would leave too
  little room for the rest, they scroll by themselves.

  Background:
    Given a window that is 1440 wide and 800 high
    And work whose agent is on the step "Run the code-review agent"

  Scenario Outline: With <how many>, the button and the words of the flow are in view however wide the window is
    Given its agent handed over "Reviewed", with the pull requests 441 to <last> of quietloop/switchyard
    And the work came to the gate "Merge"
    When the human opens the page of the work
    Then the step has a button to open each of the pull requests 441 to <last>, and no other link
    And at the widths "960, 1280, 1440, 1920" the button "Mark as done" under the handoff is wholly in view
    And at the widths "960, 1280, 1440, 1920" what the flow says of the step is wholly in view

    Examples:
      | how many         | last |
      | 1 pull request   | 441  |
      | 4 pull requests  | 444  |
      | 14 pull requests | 454  |
      | 40 pull requests | 480  |

  Scenario: With 40 pull requests, "Mark as done" is there to be pressed, and finishes the work
    Given its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
    And the work came to the gate "Merge"
    And the human is on the page of the work
    And the button "Mark as done" under the handoff is wholly in view
    When the human presses "Mark as done" under the handoff
    Then the work is done

  Scenario Outline: <how many> beside "Mark as done", on one line with it
    Given its agent handed over "Reviewed", with the pull requests 441 to <last> of quietloop/switchyard
    And the work came to the gate "Merge"
    When the human opens the page of the work
    Then the links of the open tab stand on one line with the button "Mark as done", to the left of it

    Examples:
      | how many                | last |
      | One pull request stands | 441  |
      | Two pull requests stand | 442  |

  Scenario: Eight pull requests take the lines that they need, and none is out of view
    Given its agent handed over "Reviewed", with the pull requests 441 to 448 of quietloop/switchyard
    And the work came to the gate "Merge"
    When the human opens the page of the work
    Then at the widths "960, 1280, 1440, 1920" each of the 8 links of the open tab is wholly in view

  Scenario: The mouse wheel brings the last of 40 into view, and the rest stays in view
    Given its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
    And the work came to the gate "Merge"
    And the human is on the page of the work
    When the human turns the mouse wheel over the links of the open tab, to their end
    Then the last link of the open tab is wholly in view
    And the button "Mark as done" under the handoff is wholly in view
    And what the flow says of the step is wholly in view

  Scenario: The Tab key brings each of 40 into view, and the rest stays in view
    Given its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
    And the work came to the gate "Merge"
    And the human is on the page of the work
    When the human goes from the first link of the open tab to the last with the Tab key
    Then each of those 40 links was wholly in view while it had the focus, with the ring around it
    And the button "Mark as done" under the handoff is wholly in view
    And what the flow says of the step is wholly in view

  Scenario: The last of 40 opens with the mouse
    Given an empty page stands in for each page of github.com
    And its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
    And the work came to the gate "Merge"
    And the human is on the page of the work
    And the human turned the mouse wheel over the links of the open tab, to their end
    And the last link of the open tab is wholly in view
    When the human presses the last link of the open tab
    Then "https://github.com/quietloop/switchyard/pull/480" is open in a tab of its own, beside the app

  Scenario: The last of 40 opens with the keyboard
    Given an empty page stands in for each page of github.com
    And its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
    And the work came to the gate "Merge"
    And the human is on the page of the work
    And the human went from the first link of the open tab to the last with the Tab key
    When the human presses the key "Enter"
    Then "https://github.com/quietloop/switchyard/pull/480" is open in a tab of its own, beside the app

  Scenario: The buttons that open them are a list with a name, so that a screen reader says how many there are
    Given its agent handed over "Reviewed", with the pull requests 441 to 444 of quietloop/switchyard
    And the work came to the gate "Merge"
    When the human opens the page of the work
    Then the step has a list called "Pull and merge requests", with 4 links in it

  Scenario: Without any there is no such list
    Given the work came to the gate "Merge"
    When the human opens the page of the work
    Then the step has no list, and no link
