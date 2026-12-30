Feature: The Add a flow form opens and shuts

  The form has one box, to describe a flow in. Claude writes the flow, and nothing is added before the
  human says so.

  Rule: It opens on the Flows view, ready to be typed in

    Scenario: The box has the focus, and the form says what to write in it
      Given the human is on the Flows view
      When the human opens the Add a flow form
      Then the human can type in the box "Describe the flow" at once
      And the Add a flow form says "Say what the work is, what the agent does and where you want to approve. Claude writes the flow, and you see it before it is added."

  Rule: The human can leave it in every way that a form is left

    Scenario Outline: The button "<button>" shuts it, and Claude is asked for nothing
      Given the human is in the Add a flow form
      When the human presses "<button>" in the Add a flow form
      Then the Add a flow form is shut
      And Claude was asked for no flow

      Examples:
        | button |
        | Cancel |
        | Close  |

    Scenario: The key Escape shuts it, and Claude is asked for nothing
      Given the human is in the Add a flow form
      When the human presses the key "Escape"
      Then the Add a flow form is shut
      And Claude was asked for no flow

    Scenario: A draft that was left is gone when the form is opened again
      Given the Add a flow form shows the flow "Bug fix", which Claude wrote
      And the human pressed "Close" in the Add a flow form
      When the human opens the Add a flow form
      Then the box "Describe the flow" is empty
      And the Add a flow form shows no flow

  Rule: A click beside it shuts it only while there is nothing to lose

    Scenario: Before Claude is asked, it shuts
      Given the human is in the Add a flow form
      When the human clicks beside the Add a flow form
      Then the Add a flow form is shut

    Scenario: While Claude writes, it stays
      Given the human described a flow in the form, and Claude is writing it
      When the human clicks beside the Add a flow form
      Then the Add a flow form is still open
      And the Add a flow form says that Claude is writing

    Scenario: Once there is a draft, it stays, and so does the draft
      Given the Add a flow form shows the flow "Bug fix", which Claude wrote
      When the human clicks beside the Add a flow form
      Then the Add a flow form is still open
      And the Add a flow form shows the flow "Bug fix"
