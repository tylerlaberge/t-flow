Feature: One file is shown large, over the list of them all

  Background:
    Given work whose agent is on the step "Implement"

  Scenario: A recording plays in place, with its caption and who made it
    Given its agent made the recording "recordings/dlq-replay-selected.webm" in its worktree
    And its agent attached the file "recordings/dlq-replay-selected.webm", with the caption "Replays three dead letters."
    When the human opens the tab "Attachments" of the work
    Then the file that is shown large is "dlq-replay-selected.webm"
    And it says each of these:
      | Agent                       |
      | Develop · cycle 1           |
      | Replays three dead letters. |
    And it is a player of the recording, with buttons to play and to stop it

  Scenario: A screenshot is shown as a picture
    Given the human attached the file "degraded-badge-sketch.png"
    When the human opens the tab "Attachments" of the work
    Then it is the picture "degraded-badge-sketch.png"

  Scenario: A text file is shown as its text
    Given the human attached the file "vitest-dlq.log"
    When the human opens the tab "Attachments" of the work
    Then the file that is shown large is "vitest-dlq.log"
    And it says each of these:
      | Tests  11 passed (11) |

  Rule: The newest recording is shown first, and any other that the human picks

    Scenario: A recording comes before a file that is newer
      Given its agent made the recording "recordings/dlq-replay-selected.webm" in its worktree
      And its agent attached the file "recordings/dlq-replay-selected.webm"
      And the human attached the file "degraded-badge-sketch.png"
      When the human opens the tab "Attachments" of the work
      Then the file that is shown large is "dlq-replay-selected.webm"

    Scenario: Of two recordings it is the newer
      Given its agent made the recording "recordings/first.webm" in its worktree
      And its agent attached the file "recordings/first.webm"
      And its agent made the recording "recordings/second.webm" in its worktree
      And its agent attached the file "recordings/second.webm"
      When the human opens the tab "Attachments" of the work
      Then the file that is shown large is "second.webm"

    Scenario: The human picks another from the list
      Given its agent made the recording "recordings/dlq-replay-selected.webm" in its worktree
      And its agent attached the file "recordings/dlq-replay-selected.webm"
      And the human attached the file "degraded-badge-sketch.png"
      And the human opened the tab "Attachments" of the work
      When the human picks the file "degraded-badge-sketch.png" from the list
      Then the file that is shown large is "degraded-badge-sketch.png"
      And it is the picture "degraded-badge-sketch.png"

  Scenario: It can be downloaded, under its own name
    Given the human attached the file "vitest-dlq.log"
    And the human opened the tab "Attachments" of the work
    When the human downloads the file that is shown large
    Then the browser saves it as "vitest-dlq.log", just as it was attached
