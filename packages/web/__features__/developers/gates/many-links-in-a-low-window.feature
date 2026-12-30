Feature: In a low window the links make room for the decision, and are no shorter than they have to be

  How many lines of links there are at once depends on how high the window is. The lower it is, the sooner they
  scroll by themselves. A few of them stay in view for as long as there is room.

  Rule: The decision and what is decided about stay in view, down to a window 600 high

    Scenario: On a step that is the human's alone, with 40 pull requests
      Given a window that is 960 wide and 600 high
      And work whose agent is on the step "Run the code-review agent"
      And its agent handed over "Reviewed", with the pull requests 441 to 480 of quietloop/switchyard
      And the work came to the gate "Merge"
      When the human opens the page of the work
      Then the button "Mark as done" under the handoff is wholly in view
      And what the flow says of the step is wholly in view

    Scenario: At a gate, with 40 links
      Given a window that is 960 wide and 600 high
      And work whose agent is on the step "Write the plan"
      And its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
      When the human opens the page of the work
      Then the button "Approve" under the handoff is wholly in view
      And the button "Request changes" under the handoff is wholly in view
      And the summary is wholly in view

    Scenario: A request for changes needs more room for its note, and has it in a window 700 high
      Given a window that is 960 wide and 700 high
      And work whose agent is on the step "Write the plan"
      And its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
      And the human is on the page of the work
      When the human presses "Request changes" under the handoff
      Then the button "Cancel" under the handoff is wholly in view
      And the button "Send back to Plan" under the handoff is wholly in view
      And the summary is wholly in view

    Scenario: In a window 600 high, the buttons of a request for changes are in view all the same
      Given a window that is 960 wide and 600 high
      And work whose agent is on the step "Write the plan"
      And its agent handed over the summary "One part for each plan.", with the pull requests 441 to 480 of quietloop/switchyard, each under a name of 70 characters
      And the human is on the page of the work
      When the human presses "Request changes" under the handoff
      Then the button "Cancel" under the handoff is wholly in view
      And the button "Send back to Plan" under the handoff is wholly in view

    Scenario: A title that takes three lines does not push the decision out of view either
      Given a window that is 960 wide and 700 high
      And work whose agent is on the step "Write the plan"
      And its agent handed over "Plan: hold the events API to a limit for each key and for each plan, count what is over it, tell the customer how much is left in every answer, and say in the docs what to do", with the pull requests 441 to 480 of quietloop/switchyard
      When the human opens the page of the work
      Then the button "Approve" under the handoff is wholly in view
      And the button "Request changes" under the handoff is wholly in view

  Rule: Four links are all in view in a window 700 high

    Background:
      Given a window that is 1440 wide and 700 high
      And work whose agent is on the step "Write the plan"
      And its agent handed over the summary "One part for each plan.", with the pull requests 441 to 444 of quietloop/switchyard, each under a name of 50 characters

    Scenario: At a gate, with the buttons and the summary
      When the human opens the page of the work
      Then at the widths "960, 1280, 1440, 1920" each of the 4 links of the open tab is wholly in view
      And at the widths "960, 1280, 1440, 1920" the button "Approve" under the handoff is wholly in view
      And at the widths "960, 1280, 1440, 1920" the summary is wholly in view

    Scenario: In the last handoff, once the human has approved
      Given the human approved
      When the human opens the tab "Handoff" of the work
      Then at the widths "960, 1280, 1440, 1920" each of the 4 links of the open tab is wholly in view
      And at the widths "960, 1280, 1440, 1920" the summary is wholly in view
