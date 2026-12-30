Feature: Git ignores the worktrees of agents in ".t-flow", and nothing else there

  The worktrees are in ".t-flow/worktrees" unless the settings say otherwise, and T-Flow has git ignore them, by
  ".t-flow/.gitignore". Whatever else lies in ".t-flow" is the repository's own, for the human to commit or not.

  Scenario: A folder beside the worktrees is new to git, as it would be anywhere
    Given T-Flow runs
    When a file ".t-flow/worktrees/tf-1/README.md" and a file ".t-flow/state/notes.md" lie in the repository
    Then git finds these new files in the repository, and nothing else new:
      | .t-flow/.gitignore     |
      | .t-flow/state/notes.md |
