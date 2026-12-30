Feature: Work says which heavy commands its agent runs, and which wait for their turn

  Background:
    Given only 1 command that begins with "check all" may run at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"

  Scenario: Each command is there, with whether it runs or waits
    Given the agent of "Rate-limit the events API" is running "check all unit"
    When the agent of "CSV export for the delivery log" starts "check all types"
    Then the work "Rate-limit the events API" says of its heavy commands:
      | command        | state   |
      | check all unit | running |
    And the work "CSV export for the delivery log" says of its heavy commands:
      | command         | state   |
      | check all types | waiting |

  Scenario: The app is told as a command starts
    Given the app listens to what changes
    When the agent of "CSV export for the delivery log" starts "check all types"
    Then the app is told that the work runs the heavy command "check all types"

  Rule: While a command waits, the work says so in place of the tool call that runs it

    Background:
      Given the agent of "Rate-limit the events API" is running "check all unit"
      And that agent is running the command "check all types"

    Scenario: It says what it waits for, and how many run
      When the agent of "CSV export for the delivery log" starts "check all types"
      Then the work "CSV export for the delivery log" comes to say that this is happening now: "Waits for a turn to run check all types. 1 of 1 is running."

    Scenario: It says the tool call again once the command has its turn
      Given the agent of "CSV export for the delivery log" waits to run "check all types"
      When the check "unit" ends
      Then the work "CSV export for the delivery log" comes to say that this is happening now: "Bash check all types"
