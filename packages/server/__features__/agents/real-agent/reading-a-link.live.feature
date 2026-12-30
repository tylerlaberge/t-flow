Feature: A real agent reads the link that its work came from

  Scenario: It names the work after what it read, and links what the flow has it link
    Given agents run under the setting "permissions: auto"
    And a real agent at work on the link "https://example.com/", by the flow "Linked"
    And the work is called "example.com" until its agent has read that
    When the real agent has come to the gate "Check the title"
    Then the work is no longer called "example.com"
    And the links of the work are called:
      | example.com |
      | PR #1       |
      | PR #2       |
