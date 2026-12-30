Feature: The app says that the worktree of work is gone, and has it made anew with Retry

  The worktrees of a repository are in the folder of the repository, unless the settings say otherwise. So they are
  gone with a copy that was deleted, and the new copy has the branches alone that were pushed.

  Background:
    Given the settings leave the worktrees where T-Flow puts them by itself
    And an agent at work on "Rate-limit the events API"
    And every branch of quietloop/switchyard was pushed
    And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
    And the human said that the new copy is the one they had

  Scenario: Its row says so, and has Retry
    When the human opens the board
    Then "Needs you" has the row "Rate-limit the events API", which says "Failed"
    And the row "Rate-limit the events API" contains the words "Its worktree is gone"
    And the row "Rate-limit the events API" shows the button "Retry"

  Scenario: Its page says so too, and the work can go on from there
    Given the human is on the page of "Rate-limit the events API"
    And the session shows "Its worktree is gone"
    When the human presses "Retry from here" among the marks of the session
    Then the head of the page says "Agent"

  Scenario: With Retry the work goes on, and its session still tells what happened
    Given the human is on the board
    When the human presses "Retry" on the row "Rate-limit the events API"
    Then "In flight" has the row "Rate-limit the events API", which says "Agent"
    When the human opens the page of "Rate-limit the events API"
    Then the session shows "Its worktree is gone"
