Feature: A command is heavy if it begins as one that the settings name

  The check "file" of "check one file" runs until it ends, as those of "check all" do.

  Scenario: One that the settings do not name runs at once, whatever else runs
    Given only 1 command that begins with "check all" may run at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the agent of "Rate-limit the events API" is running "check all unit"
    When the agent of "CSV export for the delivery log" starts "check one file"
    Then the checks "unit" and "file" run, and no other
    And 1 of 1 heavy commands runs, and 0 wait

  Scenario: Where the settings name a program alone, all that it does is heavy
    Given only 1 command that begins with "check" may run at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the agent of "Rate-limit the events API" is running "check all unit"
    When the agent of "CSV export for the delivery log" starts "check one file"
    Then 1 of 1 heavy commands runs, and 1 waits
    And the check "unit" runs, and no other

  Scenario: Where the settings name two of one program, both are heavy
    Given only 1 command that begins with "check all" or "check one" may run at once
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    And the agent of "Rate-limit the events API" is running "check one file"
    When the agent of "CSV export for the delivery log" starts "check all types"
    Then 1 of 1 heavy commands runs, and 1 waits
    And the check "file" runs, and no other

  Scenario: Where the settings name none, nothing waits, and there is nothing to count
    Given no command is heavy, as the settings name none
    And an agent at work on "Rate-limit the events API"
    And an agent at work on "CSV export for the delivery log"
    When the agent of "Rate-limit the events API" starts "check all unit"
    And the agent of "CSV export for the delivery log" starts "check all types"
    Then the checks "unit" and "types" run, and no other
    And T-Flow counts no heavy commands

  Rule: However an agent starts it

    Background:
      Given only 1 command that begins with "check all" may run at once
      And an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"

    Scenario: Left running in the background, it keeps its place until it ends
      Given the agent of "Rate-limit the events API" left "check all unit" running in the background
      When the agent of "CSV export for the delivery log" starts "check all types"
      Then 1 of 1 heavy commands runs, and 1 waits
      And the check "unit" runs, and no other

    Scenario: From a script of the agent's own it waits too
      Given the agent of "Rate-limit the events API" is running "check all unit"
      And the agent of "CSV export for the delivery log" wrote the script "prove.sh":
        """
        cd src && check all types
        """
      When the agent of "CSV export for the delivery log" starts "sh prove.sh"
      Then 1 of 1 heavy commands runs, and 1 waits
      And the check "unit" runs, and no other

    Scenario: One that starts another is one command, and does not wait for itself
      When the agent of "Rate-limit the events API" starts "check all everything with unit"
      Then the checks "everything" and "unit" run, and no other
      And 1 of 1 heavy commands runs, and 0 wait

    Scenario: Its words reach the program as the agent wrote them
      When the agent of "Rate-limit the events API" starts this:
        """
        check all 'the "unit" tests, $HOME and *'
        """
      Then the check 'the "unit" tests, $HOME and *' runs, and no other
