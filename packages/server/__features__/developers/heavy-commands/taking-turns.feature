Feature: Heavy commands take turns, over all agents

  What fills a machine are the builds and the test suites that agents run. The settings name those commands and
  say how many may run at once. The others wait for their turn.

  The heavy command here is "check all", which runs the check that it names, such as "unit", until that ends.

  Rule: With room for one, the others wait

    Background:
      Given only 1 command that begins with "check all" may run at once
      And an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"

    Scenario: A heavy command runs at once while there is room
      When the agent of "Rate-limit the events API" starts "check all unit"
      Then the check "unit" runs, and no other
      And 1 of 1 heavy commands runs, and 0 wait

    Scenario: It waits while that of another agent runs
      Given the agent of "Rate-limit the events API" is running "check all unit"
      When the agent of "CSV export for the delivery log" starts "check all types"
      Then 1 of 1 heavy commands runs, and 1 waits
      And these checks have started, in this order:
        | unit |

    Scenario: It starts by itself when the one before it ends
      Given the agent of "Rate-limit the events API" is running "check all unit"
      And the agent of "CSV export for the delivery log" waits to run "check all types"
      When the check "unit" ends
      Then the check "types" runs, and no other
      And 1 of 1 heavy commands runs, and 0 wait

    Scenario: They take their turns in the order in which they asked
      Given an agent at work on "Bump Node to 22"
      And the agent of "Rate-limit the events API" is running "check all unit"
      And the agent of "Bump Node to 22" waits to run "check all types"
      And the agent of "CSV export for the delivery log" waits to run "check all lint"
      And 1 of 1 heavy commands runs, and 2 wait
      When these checks run alone and end, one after the other:
        | unit  |
        | types |
        | lint  |
      Then 0 of 1 heavy commands run, and 0 wait
      And these checks have started, in this order:
        | unit  |
        | types |
        | lint  |

  Rule: With room for two, each agent still runs one at a time

    Background:
      Given only 2 commands that begin with "check all" may run at once
      And an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"

    Scenario: Those of two agents run side by side, and that of a third waits
      Given an agent at work on "Bump Node to 22"
      And the agent of "Rate-limit the events API" is running "check all unit"
      And the agent of "CSV export for the delivery log" is running "check all types"
      When the agent of "Bump Node to 22" starts "check all lint"
      Then 2 of 2 heavy commands run, and 1 waits
      And the checks "unit" and "types" run, and no other

    Scenario: That of another agent goes before the second of an agent whose first still runs
      Given the agent of "Rate-limit the events API" is running "check all unit"
      And the agent of "Rate-limit the events API" waits to run "check all types"
      When the agent of "CSV export for the delivery log" starts "check all lint"
      Then the checks "unit" and "lint" run, and no other
      And 2 of 2 heavy commands run, and 1 waits

  Rule: A place is free again however a command ends

    Background:
      Given only 1 command that begins with "check all" may run at once
      And an agent at work on "Rate-limit the events API"
      And an agent at work on "CSV export for the delivery log"
      And the agent of "Rate-limit the events API" is running "check all unit"

    Scenario: The command is killed
      Given the agent of "CSV export for the delivery log" waits to run "check all types"
      When the check "unit" is killed
      Then the check "types" runs, and no other

    Scenario: An agent gives up one that waits, which is counted no more
      Given an agent at work on "Bump Node to 22"
      And the agent of "CSV export for the delivery log" waits to run "check all types", which it can still give up
      And the agent of "Bump Node to 22" waits to run "check all lint"
      When the agent of "CSV export for the delivery log" gives it up
      Then 1 of 1 heavy commands runs, and 1 waits

    Scenario: The next in line then goes in its place
      Given an agent at work on "Bump Node to 22"
      And the agent of "CSV export for the delivery log" waits to run "check all types", which it can still give up
      And the agent of "Bump Node to 22" waits to run "check all lint"
      And the agent of "CSV export for the delivery log" gave it up
      When the check "unit" ends
      Then the check "lint" runs, and no other
      And these checks have started, in this order:
        | unit |
        | lint |
