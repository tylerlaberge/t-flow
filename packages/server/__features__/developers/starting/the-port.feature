Feature: T-Flow leaves a port to the program that has it

  T-Flow listens on port 4317 where it can, so that its address stays the same. "localhost" is several
  addresses of the machine, and a browser goes on to the next when it finds nobody at the first. So a program
  that has the port at any of them has it.

  Scenario Outline: Another program listens on it, at the address <address>
    Given another program listens on a port, at the address "<address>"
    When T-Flow looks whether it can have that port
    Then it takes any free port in its place

    Examples:
      | address   |
      | 127.0.0.1 |
      | ::1       |
      | 0.0.0.0   |
      | ::        |

  Scenario: Nobody has it
    Given another program listened on a port, and has ended
    When T-Flow looks whether it can have that port
    Then it takes that port
