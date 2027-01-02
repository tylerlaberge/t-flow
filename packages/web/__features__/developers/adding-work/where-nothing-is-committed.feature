Feature: The Add work form says that the repository has no commits yet, and keeps what was typed

  An agent's branch has to start from a commit. The human can make one in a terminal and come back to the form.

  Background:
    Given the repository has no commits yet
    And the human is in the Add work form

  Scenario: It says so, and what to do about it
    Given the human described the work as "Say hello"
    When the human starts the work
    Then the Add work form says what went wrong: "This repository has no commits yet, and an agent's branch has to start from one. Make a first commit, then add the work again."
    And it offers no details of that, and nothing to copy

  Scenario: All that the human typed and attached is still in the form
    Given the human described the work as "Say hello"
    And the human added for the agent "In English."
    And the human attached these files:
      | vitest-dlq.log |
    When the human starts the work
    Then the Add work form says what went wrong: "This repository has no commits yet, and an agent's branch has to start from one. Make a first commit, then add the work again."
    And the box "Describe the work" of the form says "Say hello"
    And the box "Anything to add for the agent (optional)" of the form says "In English."
    And the form lists these files:
      | file           | size  |
      | vitest-dlq.log | 121 B |

  Scenario: After a first commit the same form starts the work
    Given the human described the work as "Say hello"
    And the human started the work
    And the Add work form says what went wrong: "This repository has no commits yet, and an agent's branch has to start from one. Make a first commit, then add the work again."
    And the human made a first commit
    When the human starts the work
    Then the Add work form is shut
    And "In flight" has the row "Say hello", which says "Agent"
