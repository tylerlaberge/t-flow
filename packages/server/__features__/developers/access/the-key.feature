Feature: T-Flow has one key, which it keeps for the human

  There is one key, as there is one server and one board. T-Flow makes it once, and keeps it in the home
  folder, so that a page which is open goes on working when T-Flow is started again.

  In what the command prints, {address} stands for where T-Flow listens, and {key} for its key.

  Scenario: It opens the board from every repository
    Given the human has the key of T-Flow
    When the human types "t-flow start --no-open" in quietloop/ledger
    Then the command prints the line "Open it at {address}/?key={key}&in=ledger"

  Scenario: It is as long as 32 bytes are, so that nobody can guess it
    When the human starts T-Flow
    Then the key of T-Flow is 32 bytes, written so that an address can hold them

  Scenario: No two developers have the same
    Given the human has the key of T-Flow
    When T-Flow is stopped, and started for another developer, who has a home folder of their own
    Then the key of the other developer is not the one that the human has

  Rule: It stays the same

    Background:
      Given the human has the key of T-Flow

    Scenario: After a restart
      When T-Flow restarts
      Then T-Flow has the key that the human has

    Scenario: After a crash
      When T-Flow is killed, and starts again
      Then T-Flow has the key that the human has

    Scenario: Only when its file is deleted is another made, and the one before opens nothing
      When T-Flow is stopped, and starts again after its file "key" was deleted
      Then T-Flow has another key than the human has
      And a caller who shows the key that the human has is refused with status 401 and the code "no_key"

  Rule: It is kept in the home folder, and in no repository

    Scenario: Its file holds it, for the human alone
      When the human starts T-Flow
      Then the file "key" of the home folder holds the key of T-Flow, and has the mode 600
      And the repository has no ".git/t-flow/key"

    Scenario: To ask how T-Flow stands makes none, where it never ran
      When the human types "t-flow status"
      Then the home folder has no "key"
      And the repository has no ".git/t-flow"
