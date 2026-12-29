Feature: The first flow of all

  T-Flow brings no flows, and there is no flows file until the human adds a flow, or writes one.

  Background:
    Given there are no flows yet

  Scenario: It makes the flows file, with how a flow is written above it
    Given the human has the draft "Bug fix"
    When the human adds the draft
    Then the flows file begins with "# Your flows, for every repository"
    And the flows file contains each of these:
      | #   by: agent |
      | #   by: human |
    And the flows file ends with an empty line, "flows:" and the flow as the draft has it

  Scenario: It is the default, being the only one
    Given the human has the draft "Bug fix"
    When the human adds the draft
    Then the draft was the default
    And the flow that was added is called "Bug fix", has the id "bug-fix" and is the default

  Scenario: The file never names it as the default, though Claude wrote it so
    Given Claude will write the flow "Bug fix" with "default: true" in it
    When the human describes a flow
    Then the draft is the default
    And the draft is not written with the word "default"

  Scenario: Work can be added, and follows it
    Given the human added the flow "Bug fix"
    When the human adds the work "Retries loop forever on a 410", and names no flow
    Then the work follows the flow "Bug fix", which takes a description
    And the work is on the step "Write a failing test" of the stage "Reproduce", in cycle 1
