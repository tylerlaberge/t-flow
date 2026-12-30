Feature: The human has Claude change the flow, as often as they like

  Below the flow that Claude wrote is a box, "What to change", and the button "Rewrite it".

  Background:
    Given the Add a flow form shows the flow "Bug fix", which Claude wrote

  Rule: Claude writes the flow again, with the change in it

    Scenario: "Rewrite it" is off with nothing to change
      Then the button "Rewrite it" of the Add a flow form is off

    Scenario: "Rewrite it" is on once a change is typed
      When the human types "I want to approve the test before the fix." in the box "What to change"
      Then the button "Rewrite it" of the Add a flow form is on

    Scenario: The new flow is shown in place of the old, and the box is empty again
      Given the human asked in the form for a gate on the test, and Claude is writing it
      When Claude writes the flow "Bug fix" again, with a gate "Approve the test"
      Then the table of the flow in the form has these steps, in this order:
        | who   | step                 |
        | Agent | Write a failing test |
        | You   | Approve the test     |
        | Agent | Fix the bug          |
        | You   | Look it over         |
      And the flow in the form says each of these:
        | 2 stages · 4 steps · 2 gates |
      And the box "What to change" is empty

    Scenario: Claude is told the flow as it stands, and the change
      Given Claude will write the flow "Bug fix" again, with a gate "Approve the test"
      And the human typed "I want to approve the test before the fix." in the box "What to change"
      When the human presses "Rewrite it" in the Add a flow form
      Then the flow in the form has the step "Approve the test"
      And what Claude was asked last contains each of these:
        | name: Look it over                         |
        | I want to approve the test before the fix. |

    Scenario: With a change typed, Command and Enter have the flow changed, and do not add it
      Given Claude will write the flow "Bug fix" again, with a gate "Approve the test"
      And the human typed "I want to approve the test before the fix." in the box "What to change"
      When the human presses the key "Meta+Enter"
      Then the flow in the form has the step "Approve the test"
      And what Claude was asked last contains each of these:
        | name: Look it over                         |
        | I want to approve the test before the fix. |
      And the flows file is as it was

    Scenario: A rewrite that fails keeps the flow there was, and what to change in it
      Given Claude cannot be asked: "Claude did not answer in time"
      And the human typed "I want to approve the test before the fix." in the box "What to change"
      When the human presses "Rewrite it" in the Add a flow form
      Then the Add a flow form tells the problem "Claude did not answer in time"
      And the flow in the form says each of these:
        | 2 stages · 3 steps · 1 gate |
      And the box "What to change" says "I want to approve the test before the fix."

  Rule: While Claude writes it again, it is not asked twice, and the old flow is not added

    Scenario: The form says that Claude is writing, and both buttons are off
      When the human asks in the form for a gate on the test
      Then the Add a flow form says that Claude is writing
      And the button "Rewrite it" of the Add a flow form is off
      And the button "Add flow" of the Add a flow form is off

    Scenario: Command and Enter do nothing either
      Given the human asked in the form for a gate on the test, and Claude is writing it
      When the human presses the key "Meta+Enter"
      Then the Add a flow form says that Claude is writing
      And Claude was asked for a flow 2 times
      And the flows file is as it was

  Rule: The human can start over

    Scenario: "Start over" goes back to the description, as it was written
      When the human presses "Start over" in the Add a flow form
      Then the Add a flow form shows no flow
      And the box "Describe the flow" says "A bug fix. I look the fix over."
      And the human can type in the box "Describe the flow" at once
      And the button "Write the flow" of the Add a flow form is on
