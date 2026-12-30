Feature: Each piece of work gets a branch and a worktree of its own

  Scenario: The branch is named for the work, and made from the repository's current commit
    When the human adds work described as "Bump Node to 22 and fix the Docker build"
    Then the work is on the branch "tf/bump-node-to-22-and-fix-the-docker-build"
    And git has that branch, at the current commit of "main"

  Scenario: The worktree is in the folder that the settings name, with that branch checked out
    When the human adds work described as "Bump Node to 22 and fix the Docker build"
    Then the worktree of the work is in the folder for worktrees that the settings name
    And git has that worktree, with the branch "tf/bump-node-to-22-and-fix-the-docker-build" checked out

  Scenario: A long title is cut to a branch name of a readable length
    When the human adds work described as "Endpoint health: mark an endpoint degraded after 5 consecutive failures and slow its deliveries to one probe a minute"
    Then the work is on the branch "tf/endpoint-health-mark-an-endpoint-degraded-after-5"
    And the name of that branch has at most 60 characters

  Scenario: Two pieces of work with the same title get branches of their own
    Given work described as "Bump Node to 22"
    And the work is on the branch "tf/bump-node-to-22"
    When the human adds work described as "Bump Node to 22"
    Then the work is on the branch "tf/bump-node-to-22-2"

  Rule: The human can name the branch

    Scenario: The branch is called what the human says
      When the human adds work described as "Bump Node to 22", on the branch "chore/node-22"
      Then the work is on the branch "chore/node-22"
      And git has that branch, at the current commit of "main"

    Scenario: The name of a branch that is there already is refused
      Given there is a branch "chore/node-22" already
      When the human adds work described as "Bump Node to 22", on the branch "chore/node-22"
      Then the request is refused with status 409 and the code "branch_exists"
      And there is no work on the board
