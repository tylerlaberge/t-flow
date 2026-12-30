Feature: An agent hands files over with its step

  Scenario: They are shown with the handoff, and the work has them from then on
    Given work whose agent is on the step "Run the code-review agent"
    And its agent wrote "# Findings" into the file "review-findings.md" of its worktree
    And its agent made the recording "recordings/replay.webm" in its worktree
    When its agent hands over "Code review: 3 findings, 2 fixed", with these files of its worktree:
      | review-findings.md     |
      | recordings/replay.webm |
    Then the handoff to judge is "Code review: 3 findings, 2 fixed"
    And that handoff shows these files:
      | review-findings.md |
      | replay.webm        |
    And the files of the work are:
      | name               | kind          | bytes | added by  | stage  | cycle |
      | review-findings.md | text/markdown | 10    | the agent | Review | 1     |
      | replay.webm        | video/webm    | 6000  | the agent | Review | 1     |

  Scenario: A handoff that names a file which is not there is refused, and the step is not over
    Given work whose agent is on the step "Implement"
    When its agent tries to hand over "Implemented", with the file "recordings/never-made.webm" of its worktree
    Then the request is refused with status 400 and the code "file_not_found"
    And the work is on the step "Implement" of the stage "Develop", in cycle 1
    And its agent is working
    And the work has no files
