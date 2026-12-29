Feature: The human describes a flow in the form, and Claude writes it

  Rule: "Write the flow" is off until something is described

    Scenario: It is off while the box is empty
      Given the human is on the Flows view
      When the human opens the Add a flow form
      Then the button "Write the flow" of the Add a flow form is off

    Scenario: It is on once something is described
      Given the human is in the Add a flow form
      When the human types "A bug fix. I look the fix over." in the box "Describe the flow"
      Then the button "Write the flow" of the Add a flow form is on

  Rule: Two examples are there to start from

    Scenario: One is for a GitHub issue, and one for a one-off task
      Given the human is on the Flows view
      When the human opens the Add a flow form
      Then the Add a flow form offers these examples:
        | GitHub issue |
        | One-off task |

    Scenario Outline: The example "<example>" fills the box, to send as it is or to change first
      Given the human is in the Add a flow form
      When the human takes the example "<example>"
      Then the box "Describe the flow" has "<the work>" and "<a gate>" in it
      And the human can type in the box "Describe the flow" at once
      And the button "Write the flow" of the Add a flow form is on

      Examples:
        | example      | the work                          | a gate               |
        | GitHub issue | starts from a GitHub issue        | I approve the plan   |
        | One-off task | A task I describe in my own words | I confirm the result |

    Scenario Outline: The example "<example>" asks for no review by an agent: who wants one says so
      Given the human is in the Add a flow form
      When the human takes the example "<example>"
      Then the box "Describe the flow" has none of these in it, in capitals or not:
        | review agent   |
        | reviewer agent |
        | code-review    |

      Examples:
        | example      |
        | GitHub issue |
        | One-off task |

    Scenario: One example takes the place of the other
      Given the human is in the Add a flow form
      And the human took the example "GitHub issue"
      When the human takes the example "One-off task"
      Then the box "Describe the flow" says what the example "One-off task" says, and nothing else

    Scenario: No example takes the place of the human's own words
      Given the human is in the Add a flow form
      When the human types "My own flow." in the box "Describe the flow"
      Then each example is off
      And the box "Describe the flow" says "My own flow."

  Rule: Claude is asked for what the box says

    Scenario: An example, and what the human typed after it
      Given Claude will write the flow "Bug fix"
      And the human is in the Add a flow form
      And the human took the example "One-off task"
      And the human typed " Run it on haiku." after what the box "Describe the flow" says
      When the human presses "Write the flow" in the Add a flow form
      Then the Add a flow form shows the flow "Bug fix"
      And what Claude was asked last contains each of these:
        | A task I describe in my own words |
        | Run it on haiku.                  |

    Scenario: Command and Enter ask as well as the button does
      Given Claude will write the flow "Bug fix"
      And the human is in the Add a flow form
      And the human typed "A bug fix. I look the fix over." in the box "Describe the flow"
      When the human presses the key "Meta+Enter"
      Then the Add a flow form shows the flow "Bug fix"
      And what Claude was asked last contains "A bug fix. I look the fix over."

  Rule: While Claude writes, the form waits with the human

    Scenario: It says so, holds the description still and has nothing to add
      Given the human is in the Add a flow form
      And the human typed "A bug fix. I look the fix over." in the box "Describe the flow"
      When the human presses "Write the flow" in the Add a flow form
      Then the Add a flow form says that Claude is writing
      And the human cannot type in the box "Describe the flow"
      And the button "Write the flow" of the Add a flow form is off
      And the Add a flow form has no button "Add flow"
      And the Add a flow form shows no flow

    Scenario: Cancel leaves it, and Claude is not kept at a flow that nobody waits for
      Given the human described a flow in the form, and Claude is writing it
      When the human presses "Cancel" in the Add a flow form
      Then the Add a flow form is shut
      And Claude is at work on no flow
      And the flows file is as it was
