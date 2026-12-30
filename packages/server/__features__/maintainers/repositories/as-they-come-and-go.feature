Feature: The board follows the repositories as they come and go

  T-Flow looks how each repository stands before it does anything there, and every few seconds besides.

  Here the board is by itself, with no server around it. A folder is named from the one that they are all in.

  Scenario: The agents of one that goes are let go once, and its work is taken up when it is back
    Given a repository in "switchyard" that the human trusts
    When the folder "switchyard" is moved to "away"
    And T-Flow looks again how each repository stands
    And T-Flow looks again how each repository stands
    And the folder "away" is moved to "switchyard"
    And T-Flow looks again how each repository stands
    Then since the server started, it was to do just this:
      | take up the work of switchyard     |
      | let go of the agents of switchyard |
      | take up the work of switchyard     |

  Scenario: Work is on hold unless its repository is there and trusted, or agents run in none
    Given a new repository in "first"
    And a new repository in "second"
    And T-Flow was opened in "first"
    And T-Flow was opened in "second"
    Then the work of these repositories is not on hold:
      | first  |
      | second |
    When the human trusts the repository in "second"
    Then the work of these repositories is not on hold:
      | second |
    When the folder "second" is deleted
    And T-Flow looks again how each repository stands
    Then the work of these repositories is not on hold:
      | first |
