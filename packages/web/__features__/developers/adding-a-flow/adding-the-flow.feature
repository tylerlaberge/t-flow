Feature: "Add flow" puts the flow that Claude wrote among the human's own

  The human has the flows "GitHub issue", "Quick fix" and "Hardened change" already.

  Background:
    Given the Add a flow form shows the flow "Bug fix", which Claude wrote

  Rule: It is a flow once the human adds it, and not before

    Scenario: The form shuts, and the flow is on the Flows view and in the flows file
      When the human presses "Add flow" in the Add a flow form
      Then the Add a flow form is shut
      And the Flows view has these flows, in this order:
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |
        | Bug fix         |
      And the Flows view says "2 stages · 3 steps · 1 gate" of the flow "Bug fix"
      And the Flows view says that the flows file has 4 flows
      And the flows file has the flow "Bug fix" after all that it said before

    Scenario: Command and Enter add it as well as the button does
      When the human presses the key "Meta+Enter"
      Then the Add a flow form is shut
      And the flows file has the flow "Bug fix" after all that it said before

    Scenario: Leaving the form adds nothing
      When the human presses "Close" in the Add a flow form
      Then the Add a flow form is shut
      And the Flows view has these flows, in this order:
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |
      And the flows file is as it was

    Scenario: After a change it is the flow as Claude wrote it last
      Given Claude wrote the flow again in the form, with a gate "Approve the test"
      When the human presses "Add flow" in the Add a flow form
      Then the Add a flow form is shut
      And the last flow in the flows file has these steps:
        | Write a failing test |
        | Approve the test     |
        | Fix the bug          |
        | Look it over         |

    Scenario: It can be picked for work at once
      Given the human pressed "Add flow" in the Add a flow form
      And the Add a flow form is shut
      When the human presses "Add work"
      Then the Add work form offers the flow "Bug fix", which takes a description

  Rule: The flows file has to be right before anything is added to it

    Scenario: The form says so when it is not, and keeps the flow
      Given the human saved this as the flows file, and it is not valid:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
      When the human presses "Add flow" in the Add a flow form
      Then the Add a flow form tells the problem ".t-flow/flows.yaml is not valid"
      And the Add a flow form tells the problem "Put the file right, then add the flow."
      And the Add a flow form shows the flow "Bug fix"
      And the button "Add flow" of the Add a flow form is on
