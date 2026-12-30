Feature: The human edits the flows file while T-Flow runs

  T-Flow reads the file again when it is saved, without a restart.

  Rule: What is saved holds at once

    Scenario: A change of a flow
      Given these flows, each with a step of the agent's and then a gate:
        | flow         |
        | GitHub issue |
        | Quick fix    |
      When the human changes the name of the flow "Quick fix" to "Small fix" in the flows file
      Then T-Flow has these flows, in this order:
        | flow         |
        | GitHub issue |
        | Small fix    |

    Scenario: The first flow, written by hand
      Given there are no flows yet
      When the human saves the flows file like this:
        """
        flows:
          quick-fix:
            name: Quick fix
            stages:
              - name: Fix
                steps:
                  - { by: agent, name: Make the fix, guidance: Fix it. }
        """
      Then T-Flow has these flows, in this order:
        | flow      | stages |
        | Quick fix | Fix    |
      And nothing is wrong with the flows file

    Scenario: The file is deleted, and its flows are gone with it
      Given these flows, each with a step of the agent's and then a gate:
        | flow      |
        | Quick fix |
      When the human deletes the flows file
      Then there are no flows, and nothing is wrong with that

  Rule: A file that is not valid changes nothing

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow         |
        | GitHub issue |
        | Quick fix    |

    Scenario: The flows stay as they were, and T-Flow says what is wrong
      When the human saves the flows file like this:
        """
        flows:
          broken:
            name: Broken
            stages: []
        """
      Then T-Flow says that "~/.t-flow/flows.yaml is not valid."
      And the problems of the flows file are:
        | flows.broken.stages: a flow needs at least one stage |
      And T-Flow has these flows, in this order:
        | flow         |
        | GitHub issue |
        | Quick fix    |

    Scenario: A flow that names repositories is such a problem: a flow is for every one of them
      When the human saves the flows file like this:
        """
        flows:
          quick-fix:
            name: Quick fix
            repositories: [switchyard]
            stages: [{ name: Fix, steps: [{ by: human, name: Fix it }] }]
        """
      Then T-Flow says that "~/.t-flow/flows.yaml is not valid."
      And the problems of the flows file are:
        | flows.quick-fix: Unrecognized key: "repositories" |
      And T-Flow has these flows, in this order:
        | flow         |
        | GitHub issue |
        | Quick fix    |

    Scenario: A file that cannot be read is no file without flows
      When the human puts a link to itself in the place of the flows file
      Then T-Flow says that "~/.t-flow/flows.yaml cannot be read."
      And T-Flow has these flows, in this order:
        | flow         |
        | GitHub issue |
        | Quick fix    |

    Scenario: The problem is gone once the file is valid again
      Given the human saved this as the flows file, and it is not valid:
        """
        flows: [
        """
      When the human saves the flows file like this:
        """
        flows:
          quick-fix:
            name: Quick fix
            stages: [{ name: Fix, steps: [{ by: human, name: Fix it }] }]
        """
      Then nothing is wrong with the flows file
      And T-Flow has these flows, in this order:
        | flow      |
        | Quick fix |

  Rule: Work keeps the flow that it was added with

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow      | input       |
        | Quick fix | description |
      And the work "Bump Node to 22" on the flow "Quick fix"

    Scenario: It keeps it though the file is deleted
      When the human deletes the flows file
      Then there are no flows, and nothing is wrong with that
      And the work still follows the flow "Quick fix"

    Scenario: It keeps it as it was, whatever is changed in the file
      When the human changes the input of the flow "Quick fix" to "link" in the flows file
      Then T-Flow has these flows, in this order:
        | flow      | input |
        | Quick fix | link  |
      And the flow of the work still takes a description
