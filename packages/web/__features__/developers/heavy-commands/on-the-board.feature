Feature: The board shows which heavy commands run, and which wait for their turn

  The settings name the commands that fill the machine, and how many may run at once. Here that is "check all",
  one at a time.

  Background:
    Given only 1 command that begins with "check all" may run at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the human is on the board

  Scenario: The row of an agent whose command waits says what it waits for
    Given the agent of "Rate-limit the events API" is running "check all unit"
    When the agent of "CSV export for the delivery log" starts "check all types"
    Then the row "CSV export for the delivery log" contains the words "Waits for a turn to run check all types. 1 of 1 is running."

  Rule: The status bar counts them

    Scenario: While none runs it says how many may
      Then the status bar says of heavy commands "heavy 0/1"

    Scenario: One that runs is counted
      When the agent of "Rate-limit the events API" starts "check all unit"
      Then the status bar says of heavy commands "heavy 1/1"

    Scenario: One that waits is counted too
      Given the agent of "Rate-limit the events API" is running "check all unit"
      When the agent of "CSV export for the delivery log" starts "check all types"
      Then the status bar says of heavy commands "heavy 1/1 · 1 waiting"

    Scenario: It waits no more once the first has ended
      Given the agent of "Rate-limit the events API" is running "check all unit"
      And the agent of "CSV export for the delivery log" waits to run "check all types"
      And the status bar says of heavy commands "heavy 1/1 · 1 waiting"
      When the check "unit" ends
      Then the status bar says of heavy commands "heavy 1/1"
