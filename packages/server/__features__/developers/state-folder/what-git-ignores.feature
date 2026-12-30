Feature: Nobody commits by accident what T-Flow has in a checkout

  The worktrees of agents are in ".t-flow/worktrees" unless the settings say otherwise. T-Flow has git ignore them,
  by ".t-flow/.gitignore".

  Background:
    Given T-Flow ran in the repository, and was stopped

  Scenario: Git does not see the worktrees
    When these files lie in the repository:
      | .t-flow/worktrees/tf-1/README.md |
    Then git finds these new files in the repository, and nothing else new:
      | .t-flow/.gitignore |

  Scenario: The file stays as it is while it says what it should
    When T-Flow is started there again
    Then ".t-flow/.gitignore" was not written again
    And ".t-flow/.gitignore" has the line "worktrees/"

  Scenario: It is written again when it says something else
    Given ".t-flow/.gitignore" says nothing any more
    When T-Flow is started there again
    Then ".t-flow/.gitignore" has the line "worktrees/"
