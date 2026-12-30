Feature: A flow is added to the human's file without harm to it

  The flows file is the human's own, and other programs may read it or link to it.

  Scenario: The file stays as open to others as it was, and nothing is left beside it
    Given these flows, each with a step of the agent's and then a gate:
      | flow  |
      | Spike |
    And the human opened the flows file to their group for reading, and to nobody else, while T-Flow runs
    When a flow called "Spike" is added
    Then T-Flow has these flows, in this order:
      | id      |
      | spike   |
      | spike-2 |
    And the flows file is still open to their group for reading, and to nobody else
    And the folder of the flows file has the files that it had before, and no other

  Scenario: A link in the place of the file is replaced, and what it leads to stays as it was
    Given the flows file is a link to another file, which has the flow "Spike"
    When a flow called "Spike" is added
    Then T-Flow has these flows, in this order:
      | id      |
      | spike   |
      | spike-2 |
    And the flows file is no link
    And that other file still says what it said

  Scenario: A flow whose id is a number goes after the others too, and does not become the default
    Given these flows, each with a step of the agent's and then a gate:
      | flow  |
      | Spike |
    When a flow called "404" is added
    Then the answer says that the flow has the id "404", and is not the default
    And T-Flow has these flows, in this order:
      | id    | default |
      | spike | yes     |
      | 404   |         |

  Scenario: Two that are added in the same moment are both there
    Given there are no flows yet
    When two flows called "Spike" are added in the same moment
    Then T-Flow has these flows, in this order:
      | id      |
      | spike   |
      | spike-2 |

  Rule: A flow that Claude wrote for one repository is for that one alone

    Scenario: The draft says so before it is added
      Given Claude will write the flow "Bug fix" for "quietloop/switchyard" alone
      When the human describes the flow "A bug fix, only for this repository."
      Then the draft is only for "quietloop/switchyard"

    Scenario: So does the flow, once it is added
      Given these flows, each with a step of the agent's and then a gate:
        | flow  |
        | Spike |
      And Claude will write the flow "Bug fix" for "quietloop/switchyard" alone
      And the human has the draft of that
      When the human adds the draft
      Then T-Flow has these flows, in this order:
        | flow    | only for             |
        | Spike   |                      |
        | Bug fix | quietloop/switchyard |
