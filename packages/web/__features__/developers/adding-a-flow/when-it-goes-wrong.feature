Feature: The Add a flow form says what went wrong, and loses nothing

  Rule: When there is no flow to show, the form says why and keeps the description

    Scenario: Claude cannot be asked
      Given Claude cannot be asked: "Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY"
      And the human is in the Add a flow form
      When the human describes in the form "A bug fix. I look the fix over."
      Then the Add a flow form tells the problem "Claude is not signed in"
      And the box "Describe the flow" says "A bug fix. I look the fix over."
      And the human can type in the box "Describe the flow"
      And the button "Write the flow" of the Add a flow form is on
      And the Add a flow form shows no flow

    Scenario: Claude writes no flow that T-Flow can run, and the form names what was wrong with the last
      Given Claude will answer with text that is not YAML
      And Claude will answer with a flow that sends changes to a stage it does not have
      And Claude will answer with a flow whose stage has no steps
      And the human is in the Add a flow form
      When the human describes in the form "A bug fix. I look the fix over."
      Then the Add a flow form tells the problem "Claude did not write a flow that T-Flow can run."
      And the only thing that it lists as wrong is "flows.bug-fix.stages[0].steps: a stage needs at least one step"
      And the button "Write the flow" of the Add a flow form is on

    Scenario: Trying again asks Claude anew, and the problem goes away
      Given Claude cannot be asked: "Claude did not answer in time"
      And the human is in the Add a flow form
      And the human described in the form "A bug fix. I look the fix over."
      And the Add a flow form tells the problem "Claude did not answer in time"
      And Claude will write the flow "Bug fix"
      When the human presses "Write the flow" in the Add a flow form
      Then the Add a flow form shows the flow "Bug fix"
      And the Add a flow form tells no problem
      And Claude was asked for a flow 2 times

  Rule: While T-Flow cannot be reached, nothing can be asked or added

    Scenario: The form does not open
      Given the human is on the Flows view
      When T-Flow can no longer be reached
      Then the button "Add a flow" on the Flows view is off

    Scenario: A flow that is described cannot be written
      Given the human is in the Add a flow form
      And the human typed "A bug fix. I look the fix over." in the box "Describe the flow"
      When T-Flow can no longer be reached
      Then the button "Write the flow" of the Add a flow form is off

    Scenario: A flow that Claude wrote cannot be changed or added
      Given the Add a flow form shows the flow "Bug fix", which Claude wrote
      And the human typed "I want to approve the test before the fix." in the box "What to change"
      When T-Flow can no longer be reached
      Then the button "Rewrite it" of the Add a flow form is off
      And the button "Add flow" of the Add a flow form is off

    Scenario: The form says so when it happens while Claude writes
      Given the human described a flow in the form, and Claude is writing it
      When T-Flow can no longer be reached
      Then the Add a flow form tells the problem "The server could not be reached."
      And the box "Describe the flow" says "A bug fix. I look the fix over."
