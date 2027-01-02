Feature: T-Flow goes on when nothing can be written to its terminal any more

  The terminal may have been shut, or what T-Flow prints may go to a file on a disk that is full. The app is then
  the only one that says what went wrong, and every agent stays at work.

  Scenario: Two errors after the terminal was shut
    Given an agent at work on "CSV export"
    And a hook of the repository that says "no space left on device", and fails whenever git makes a worktree
    And the terminal that T-Flow was started in was shut
    When T-Flow fails to add the work "Bump Node to 22"
    And T-Flow fails to add the work "Fix timezone drift"
    Then T-Flow keeps these errors, the newest first:
      | what it could not do               | why it says so          | about the work |
      | T-Flow failed to answer a request. | no space left on device |                |
      | T-Flow failed to answer a request. | no space left on device |                |
    And the agent of "CSV export" is still at work
