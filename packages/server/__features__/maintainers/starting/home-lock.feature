Feature: One server at a time has the lock of the home folder

  Everything T-Flow keeps is in the home folder. A server takes its lock before it touches anything
  there, so that no two servers ever write to one board.

  Scenario: While a server has the lock, no other gets it
    Given a server has the lock
    When another server asks for the lock
    Then it does not get it
    And the lock is taken

  Scenario: Once that server lets go, the next one gets it
    Given a server has the lock
    When that server lets go of the lock
    Then the lock is free
    And the next server that asks for the lock gets it

  Scenario: The lock ends with its server, however that ends
    Given a server has the lock, as a program of its own
    When that program is killed
    Then the lock is free
    And the next server that asks for the lock gets it

  Scenario: A program that has the lock keeps it from others
    Given a server has the lock, as a program of its own
    When another server asks for the lock
    Then it does not get it

  Scenario: Of six that ask in the same instant, one gets it
    Given nobody has the lock
    When 6 servers ask for the lock in the same instant, each as a program of its own
    Then 1 of them has it
