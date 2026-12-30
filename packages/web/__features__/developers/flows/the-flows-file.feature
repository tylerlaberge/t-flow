Feature: The Flows view tells of the flows file

  To change a flow the human edits the file, "~/.t-flow/flows.yaml".

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow            |
      | GitHub issue    |
      | Quick fix       |
      | Hardened change |

  Scenario: It names the file, and says how many flows it has and how to change one
    When the human opens the Flows view
    Then the Flows view says "~/.t-flow/flows.yaml" of the flows file
    And the Flows view says "3 flows" of the flows file
    And the Flows view says "Edit this file to change a flow. T-Flow reads it again when you save. Work already on the board keeps the flow it started with." of the flows file

  Scenario: "Copy path" copies where the file is on the disk
    Given the human is on the Flows view
    And the human lets the page use the clipboard
    When the human presses "Copy path" on the Flows view
    Then the clipboard has the path of the flows file on the disk

  Rule: The view follows the file, without a reload

    Scenario: A change is there as soon as it is saved
      Given the human has the flows "GitHub issue", "Quick fix" and "Hardened change" before them
      When the human changes the name of the flow "Quick fix" to "Small fix" in the flows file
      Then the Flows view has these flows, in this order:
        | GitHub issue    |
        | Small fix       |
        | Hardened change |

    Scenario: A file that is not valid is told of, and the last valid flows stay
      Given the human has the flows "GitHub issue", "Quick fix" and "Hardened change" before them
      When the human saves the flows file like this:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
      Then the Flows view tells of a problem, in these words:
        | ~/.t-flow/flows.yaml is not valid                     |
        | T-Flow keeps using the flows below until it is fixed. |
        | flows.broken.stages: a flow needs at least one stage  |
      And the Flows view has these flows, in this order:
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |
