Feature: A program that is not installed is told from one that failed

  T-Flow runs git and other programs. Where one is not installed, the developer has to hear just that.

  Scenario: A program that is not installed did not run
    When T-Flow runs the program "no-such-program"
    Then the program did not run

  Scenario: A program whose folder is gone ran, and failed
    When T-Flow runs "git status" in a folder that has been deleted
    Then the program ran, and failed
