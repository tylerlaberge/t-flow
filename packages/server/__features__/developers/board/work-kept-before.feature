Feature: Work that an earlier version kept is read as work of today

  T-Flow is updated under a board that has work on it. The first versions knew nothing of links, models, or the
  limits of the plan: work came from an issue of GitHub or from a description, and had one pull request.

  The work here is "Bump Node to 22", and an agent is on it.

  Rule: The issue it came from and its pull request are links

    Scenario: Both are, and its flow takes a link
      Given the work was kept with the issue 412 at "https://github.com/quietloop/switchyard/issues/412"
      And the work was kept with the pull request 441 at "https://github.com/quietloop/switchyard/pull/441"
      When T-Flow is updated
      Then the work comes from the link "https://github.com/quietloop/switchyard/issues/412"
      And the work has these links now, and no other:
        | link                                               | what it is         | its name |
        | https://github.com/quietloop/switchyard/issues/412 | a ticket on github | #412     |
        | https://github.com/quietloop/switchyard/pull/441   | a change on github | PR #441  |
      And its flow takes a link now

    Scenario: Work that was described has its pull request alone
      Given the work was kept with the pull request 441 at "https://github.com/quietloop/switchyard/pull/441"
      When T-Flow is updated
      Then the work is still on the board, as work that was described
      And the work has these links now, and no other:
        | link                                             | what it is         | its name |
        | https://github.com/quietloop/switchyard/pull/441 | a change on github | PR #441  |
      And its flow takes a description now

    Scenario: Work that was described and has none has no links
      Given the work was kept as it was described, with no pull request
      When T-Flow is updated
      Then the work is still on the board, as work that was described
      And the work has no links now
      And its flow takes a description now

    Scenario: The link to one page of a pull request is one to the pull request
      Given the work was kept with the pull request 441 at "https://github.com/quietloop/switchyard/pull/441/files#diff"
      When T-Flow is updated
      Then the work has these links now, and no other:
        | link                                             | what it is         | its name |
        | https://github.com/quietloop/switchyard/pull/441 | a change on github | PR #441  |

    Scenario: One that leads elsewhere is a page, whatever it was called
      Given the work was kept with the pull request 441 at "https://evil.example/x"
      When T-Flow is updated
      Then the work has these links now, and no other:
        | link                   | what it is | its name |
        | https://evil.example/x | page       | PR #441  |

    Scenario Outline: Where they have <what>, the work has no links, and is on the board all the same
      Given the work was kept with an issue and a pull request that both have the number "<number>" and the address "<address>"
      When T-Flow is updated
      Then the work is still on the board, as work that was described
      And the work has no links now

      Examples:
        | what                              | number       | address                               |
        | an address that is none of a page | 412          | javascript:alert(1)                   |
        | no address                        | 412          |                                       |
        | an address with a space in it     | 412          | https://github.com/a/b/issues/412 now |
        | a number that is none             | 412 approved | https://github.com/a/b/issues/412     |

  Rule: What that version did not know is not made up

    Background:
      Given the work was kept as it was described, with no pull request

    Scenario: No model was asked for, and none is known to run
      When T-Flow is updated
      Then the work is still on the board, as work that was described
      And it is on the flow that it was on, for which no model is named, and none was picked for the work or is known to run

    Scenario: How full the context of its agent is comes to be known when the agent says it
      When T-Flow is updated
      Then it is not known how full the context of its agent is
      When its agent says that it has 46000 of 1000000 tokens in its context
      Then the work says that 46000 of 1000000 tokens are in its context

    Scenario: No limit of the plan holds it up
      When T-Flow is updated
      Then no limit of the plan holds it up, nor anything else on the board
