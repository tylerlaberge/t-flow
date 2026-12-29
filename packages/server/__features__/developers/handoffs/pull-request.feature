Feature: The pull request of a piece of work is the one that its agent links in a handoff

  Scenario: Work has none until a handoff links one
    Given work that waits at the gate "Approve the plan"
    Then the work has no links

  Scenario: Once its agent links one, the work has it
    Given work whose agent is on the step "Write the tests first"
    When its agent hands over "Tests first: 9 tests in 2 files", with these links:
      | label              | link                                             |
      | draft pull request | https://github.com/quietloop/switchyard/pull/449 |
    Then the links of the work are:
      | url                                              | kind   | site   | name    |
      | https://github.com/quietloop/switchyard/pull/449 | change | github | PR #449 |
