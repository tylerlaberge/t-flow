Feature: The status bar says how many errors T-Flow has met since it was started

  Much of what goes wrong is the answer to nothing that the human asked for, and some of what they ask for fails
  with no word beside the button. The bar at the bottom of every view tells them that there is something to read.

  Scenario: An error is counted as it happens, in the color of a warning
    Given there is a branch "tf" already
    And the human is on the board
    And the status bar says nothing of errors
    When T-Flow fails to add the work "Bump Node to 22"
    Then the status bar says "1 error" in the amber of the human

  Scenario: What went wrong before the page was opened is counted too
    Given there is a branch "tf" already
    And T-Flow failed to add the work "Bump Node to 22"
    And T-Flow failed to add the work "CSV export"
    When the human opens the board
    Then the status bar says "2 errors" in the amber of the human

  Scenario: What fails with no word beside the button is counted
    Given work "Bump Node to 22" that failed, and a file in the place of the folder for worktrees
    And the human is on the board
    When the human presses "Retry" on the row "Bump Node to 22"
    Then the status bar says "1 error" in the amber of the human

  Rule: It is on every view

    Background:
      Given the human discarded the work "CSV export", and T-Flow failed to delete its files

    Scenario: On the page of a piece of work
      Given an agent at work on "Bump Node to 22"
      When the human opens the page of the work
      Then the status bar says "1 error" in the amber of the human

    Scenario: On the flows
      When the human opens the Flows view
      Then the status bar says "1 error" in the amber of the human

  Rule: It is loud only about what the human has not seen

    Background:
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And the human is on the board
      And the human opened the list of errors, and shut it

    Scenario: Once the list was opened, it says the same in the grey of all else
      Then the status bar says "1 error" in the grey of all else

    Scenario: It stays so when the page is loaded again
      When the human loads the page again
      Then the status bar says "1 error" in the grey of all else

    Scenario: The next error makes it amber again
      When T-Flow fails to add the work "CSV export"
      Then the status bar says "2 errors" in the amber of the human

  Rule: The errors are those of the T-Flow that runs

    Scenario: While T-Flow is away they are still there, and once it was started again they are gone
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And the human is on the board
      When T-Flow stops
      Then the app has the banner "Link lost"
      And the status bar says "1 error" in the amber of the human
      When T-Flow is started again
      Then the status bar says nothing of errors
