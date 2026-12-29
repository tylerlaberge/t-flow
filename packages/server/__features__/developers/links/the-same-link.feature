Feature: A piece of work has each link once

  An agent may hand over a link that the work has already. It stays in the place it had, by the name it had.

  Scenario: What the work came from is first, then come those of its agent, in the order in which it handed them over
    Given the default flow takes a link
    And work from the link "https://acme.atlassian.net/browse/PAY-123"
    And its agent handed over "Plan", with these links:
      | label | link                                             |
      |       | https://github.com/quietloop/switchyard/pull/441 |
      |       | https://github.com/quietloop/switchyard/pull/442 |
      |       | https://github.com/quietloop/switchyard/pull/441 |
    And the work came to the step "Write the tests first"
    When its agent hands over "Tests", with these links:
      | label        | link                                             |
      |              | https://github.com/quietloop/switchyard/pull/443 |
      | another name | https://github.com/quietloop/switchyard/pull/442 |
    Then the links of the work are:
      | name    |
      | PAY-123 |
      | PR #441 |
      | PR #442 |
      | PR #443 |

  Scenario: On a site that T-Flow knows, capitals make no other link
    Given work whose agent is on the step "Write the plan"
    When its agent hands over "Plan", with these links:
      | label | link                                             |
      |       | https://github.com/quietloop/switchyard/pull/441 |
      |       | https://GitHub.com/QuietLoop/Switchyard/pull/441 |
    Then the links of the work are:
      | url                                              |
      | https://github.com/quietloop/switchyard/pull/441 |

  Scenario: On any other site they may lead to another page
    Given work whose agent is on the step "Write the plan"
    When its agent hands over "Plan", with these links:
      | label | link               |
      | one   | https://acme.dev/a |
      | two   | https://acme.dev/A |
    Then the links of the work are:
      | url                | kind | name |
      | https://acme.dev/a | page | one  |
      | https://acme.dev/A | page | two  |
