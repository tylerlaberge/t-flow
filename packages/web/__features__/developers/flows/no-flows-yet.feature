Feature: The app says what to do while there are no flows

  T-Flow brings no flow of its own. Wherever a flow would be, the app says that there is none, what one
  is, and offers the form that adds one.

  Background:
    Given there are no flows yet

  Rule: The board offers to add a flow, in place of work

    Scenario: It says that there are none, and what a flow is
      When the human opens the board
      Then the page has the heading "No flows yet."
      And the page says "A flow is the stages a piece of work goes through, and the gates where it waits for you. Describe one, and Claude writes it."
      And the page has the button "Add a flow"

    Scenario: It does not say how to begin work, since there is no flow for it to follow
      When the human opens the board
      Then the page has the heading "No flows yet."
      And the page has no heading "The line is clear."
      And the board draws no default flow

    # The scenario has puppets for agents, which the first check names.
    Scenario: The checks made at start-up are there all the same
      When the human opens the board
      Then the board shows these checks, in this order:
        | puppet agents, driven by tests |
        | git worktrees ready            |
        | up to 4 agents at once         |

    Scenario: "Add work" is off, and says that a flow comes first
      When the human opens the board
      Then the page has the heading "No flows yet."
      And the button "Add work" of the top bar is off
      And the button "Add work" is described as "Add a flow first"

    Scenario: The key for "Add work" does nothing either
      Given the human is on the board, which has no flows
      When the human presses the key "a"
      Then the Add work form stays shut

    Scenario: Its button opens the Add a flow form, ready to be typed in
      Given the human is on the board
      When the human presses "Add a flow" on the page
      Then the human can type in the box "Describe the flow" at once

    Scenario: Once a flow is added, it says how to begin, with that flow as the default
      Given the human is on the board
      And Claude will write the flow "Bug fix"
      And the human has that flow in the Add a flow form
      When the human presses "Add flow" in the Add a flow form
      Then the Add a flow form is shut
      And the page has the heading "The line is clear."
      And the page has no heading "No flows yet."
      And the board draws the default flow "Bug fix", of "2 stages · 1 gate"
      And the button "Add work" of the top bar is on

    Scenario: A flows file that is written by hand is there without a reload
      Given the human is on the board, which has no flows
      When the human saves the flows file like this:
        """
        flows:
          quick-fix:
            name: Quick fix
            stages: [{ name: Fix, steps: [{ by: human, name: Fix it }] }]
        """
      Then the page has the heading "The line is clear."
      And the page has no heading "No flows yet."

  Rule: The Flows view offers it too

    Scenario: It says that there are none, and that describing one adds it
      When the human opens the Flows view
      Then the page has the heading "Flows"
      And the page has the heading "No flows yet."
      And the page says "Describe one, and Claude writes it."
      And the page has the button "Add a flow"

    Scenario: It names the flows file, and says when that is written
      When the human opens the Flows view
      Then the Flows view says "~/.t-flow/flows.yaml" of the flows file
      And the Flows view says "no flows" of the flows file
      And the Flows view says "T-Flow writes this file when you add the first flow. You can also write it yourself." of the flows file

    Scenario: The first flow is there as soon as it is added
      Given the human is on the Flows view
      And Claude will write the flow "Bug fix"
      And the human has that flow in the Add a flow form
      When the human presses "Add flow" in the Add a flow form
      Then the Flows view has these flows, in this order:
        | Bug fix |
      And the Flows view says "Default" of the flow "Bug fix"
      And the Flows view says "1 flow" of the flows file
      And the page has no heading "No flows yet."
