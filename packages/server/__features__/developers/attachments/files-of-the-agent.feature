Feature: An agent attaches a file of its worktree as proof

  It may be a recording of the feature at work, or a log of the tests.

  Scenario: The file is copied from the worktree, with the caption that the agent gave it
    Given work whose agent is on the step "Implement"
    And its agent made the recording "recordings/dlq-replay-selected.webm" in its worktree
    When its agent attaches the file "recordings/dlq-replay-selected.webm", with the caption "Replays three dead letters."
    Then the files of the work are:
      | name                     | kind       | bytes | added by  | stage   | cycle | caption                     |
      | dlq-replay-selected.webm | video/webm | 6000  | the agent | Develop | 1     | Replays three dead letters. |

  Scenario: It stays as it was when the agent changes its own file afterwards
    Given work whose agent is on the step "Implement"
    And its agent wrote "first run" into the file "vitest.log" of its worktree
    And its agent attached the file "vitest.log"
    When its agent writes "second run" into the file "vitest.log" of its worktree
    And the file "vitest.log" is fetched
    Then the text "first run" is sent

  Rule: An agent attaches what is in its worktree, and nothing else

    Scenario: A file outside of it is refused
      Given work whose agent is on the step "Implement"
      When its agent tries to attach the README of the repository that its worktree is of
      Then the request is refused with status 400 and the code "outside_worktree"
      And the work has no files

    Scenario: A file that is not there is refused
      Given work whose agent is on the step "Implement"
      When its agent tries to attach the file "recordings/never-made.webm"
      Then the request is refused with status 400 and the code "file_not_found"
      And the work has no files
