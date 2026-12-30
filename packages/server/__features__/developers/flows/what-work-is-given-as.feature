Feature: A flow says what its work is given as

  A flow takes a link, or a description in the human's own words. It says which with "input" in the
  flows file. A flow could once take a GitHub issue and no other link, and said so with "issue".

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow          | input       |
      | From an issue | link        |
      | Triage        | issue       |
      | One-off task  | description |
      | Chore         |             |

  Scenario: A flow takes a link or a description, and a description when it does not say
    Then T-Flow has these flows, in this order:
      | flow          | input       |
      | From an issue | link        |
      | Triage        | link        |
      | One-off task  | description |
      | Chore         | description |
    And nothing is wrong with the flows file

  Scenario: Any other word is a problem, which names the two that a flow can take
    When the human changes the input of the flow "One-off task" to "ticket" in the flows file
    Then T-Flow says that "~/.t-flow/flows.yaml is not valid."
    And the problems of the flows file are:
      | flows.one-off-task.input: must be link or description |

  Rule: Work is added with what its flow takes

    Scenario Outline: "<flow>" takes a description
      When the human adds the work "Bump Node to 22" to the flow "<flow>"
      Then the work follows the flow "<flow>", which takes a description
      And the work has the title "Bump Node to 22", and is from no link

      Examples:
        | flow         |
        | One-off task |
        | Chore        |

    Scenario Outline: "<flow>" takes a link, be it of <what>
      When the human adds the link "<link>" to the flow "<flow>"
      Then the work follows the flow "<flow>", which takes a link
      And the work is from the link "<link>", and has that link alone, called "<name>"

      Examples:
        | flow          | what           | link                                               | name    |
        | From an issue | a GitHub issue | https://github.com/quietloop/switchyard/issues/412 | #412    |
        | Triage        | a Jira ticket  | https://acme.atlassian.net/browse/PAY-123          | PAY-123 |

  Rule: Work that is given as anything else is refused, and leaves nothing behind

    Scenario Outline: "<flow>" takes no link
      When the human adds the link "https://github.com/quietloop/switchyard/issues/412" to the flow "<flow>"
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says '"<flow>" takes a description, not a link.'
      And there is no work, no branch and no worktree

      Examples:
        | flow         |
        | One-off task |
        | Chore        |

    Scenario: "From an issue" takes no description
      When the human adds the work "Bump Node to 22" to the flow "From an issue"
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says '"From an issue" takes a link, not a description.'
      And there is no work, no branch and no worktree

    Scenario: The default flow refuses it just the same when no flow is named
      When the human adds the work "Bump Node to 22", and names no flow
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says '"From an issue" takes a link, not a description.'
      And there is no work, no branch and no worktree
