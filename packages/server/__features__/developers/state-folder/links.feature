Feature: T-Flow follows no link where it would write

  What lies in the checkout of a repository may have come with it, and a link in it can lead to any place on the
  machine. T-Flow puts the worktrees of agents in ".t-flow", and a file by which git ignores them. So it does not
  start where one of these is a link.

  Scenario: It does not write the file by which git ignores the rest through one
    Given ".t-flow/.gitignore" of the repository is a link to a file of the human's
    When the human types "t-flow start --no-open"
    Then the command ends with the exit code 1
    And the first line that the command complains with is "T-Flow did not start: .t-flow/.gitignore is a symbolic link."
    And that file says what it said

  Scenario Outline: It puts nothing in a folder that "<folder>" leads to
    Given "<folder>" of the repository is a link to a folder of the human's, which has the file "notes.txt"
    When the human types "t-flow start --no-open"
    Then the command ends with the exit code 1
    And the first line that the command complains with is "T-Flow did not start: <folder> is a symbolic link."
    And that folder has the file "notes.txt" and nothing else
    And the repository has no ".git/t-flow"

    Examples:
      | folder            |
      | .t-flow           |
      | .t-flow/worktrees |
