Feature: T-Flow never loses a file of the human's in the home folder

  T-Flow writes the flows file and the settings file only where there is none, or where it was asked to add to
  one. So it has to know whether there is one, and what it writes is there whole or not at all.

  Scenario: A file that T-Flow keeps there is whole, for the human alone, and nothing else is left beside it
    Given a home folder that is empty
    When T-Flow keeps "flows: {}" there as the flows file
    Then the flows file there says "flows: {}", and has the mode 600
    And the flows file is all that is there

  Rule: It knows whether there is one

    Scenario: There is none in an empty folder
      Given a home folder that is empty
      Then T-Flow finds no flows file there

    Scenario: A link that leads nowhere counts: something of that name is there
      Given a home folder that is empty
      And the flows file there is a link that leads nowhere
      Then T-Flow finds a flows file there

    Scenario: An error does not count as none, which would have the flows written over
      Given a home folder with a flows file and no settings file, which T-Flow may not look into
      Then T-Flow cannot say whether there is a flows file, and fails with "EACCES"
      And once it may look into it, it finds a flows file and no settings file

  Rule: A second start does no harm to the T-Flow that runs

    Scenario: It makes the folder ready all the same, though files in it come and go
      Given a home folder in which 4 others make files and delete them, without a pause
      When T-Flow makes it ready 150 times
      Then none of that failed, and the home folder has the mode 700
