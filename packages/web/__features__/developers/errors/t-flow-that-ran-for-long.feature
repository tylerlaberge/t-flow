Feature: The list of errors stays right when T-Flow runs for days, or is started again

  Rule: An error of an earlier day says which day that was

    Scenario: One of yesterday has the day before the time, and one of today has the time alone
      Given T-Flow will say that it keeps an error of today and one of yesterday
      And the human is on the board
      When the human opens the list of errors
      Then the error of today says its time alone
      And the error of yesterday says its day, and then its time

  Rule: What is not kept any more still counts

    Scenario: The status bar counts all that there were
      Given T-Flow will say that it keeps 500 errors, and that it let 3 older ones go
      When the human opens the board
      Then the status bar says "503 errors" in the amber of the human

    Scenario: A single one that T-Flow let go is told of as one
      Given T-Flow will say that it keeps 500 errors, and that it let one older error go
      And the human is on the board
      When the human opens the list of errors
      Then the list of errors says "1 older error is not kept any more."

  Rule: A list that is open follows a T-Flow that is started again

    Scenario: The errors of the one before are gone, and the list says that there are none
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And the human is on the board
      And the human opened the list of errors
      And the list has 1 error
      When T-Flow stops
      And T-Flow is started again
      Then the list of errors says "Nothing went wrong."
      And the list has 0 errors
