Feature: Only the human adds a flow, and only once they trust the repository

  A flow says what agents are told. So nobody but the human has one written or adds one: whoever asks
  has to show the key, which no agent is given.

  Scenario Outline: In a repository that is not trusted yet, <what> is refused
    Given the human does not trust the repository yet
    When the human <asks>
    Then the request is refused with status 403 and the code "not_trusted"
    And Claude was asked for no flow
    And the flows file is as it was

    Examples:
      | what                     | asks                    |
      | a flow from Claude       | describes a flow        |
      | a flow in the flows file | adds the flow "Bug fix" |

  Scenario Outline: Without the key, <what> is refused
    When a caller without the key <asks>
    Then the request is refused with status 401 and the code "no_key"
    And Claude was asked for no flow
    And T-Flow has these flows, in this order:
      | flow            |
      | GitHub issue    |
      | Quick fix       |
      | Hardened change |

    Examples:
      | what                     | asks                    |
      | a flow from Claude       | describes a flow        |
      | a flow in the flows file | adds the flow "Bug fix" |

  Scenario: Without the key, nobody can answer in the place of Claude, as only the tests of T-Flow do
    When a caller without the key answers in the place of Claude
    Then the request is refused with status 401 and the code "no_key"
