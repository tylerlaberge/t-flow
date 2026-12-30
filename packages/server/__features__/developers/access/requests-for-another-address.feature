Feature: T-Flow answers only what is asked of its own address, from its own pages

  T-Flow listens on this machine alone. The page of any website can still reach it from there: the name of its
  site is made to point at this machine, or it just sends a request to another site. Such a request names
  another host, or the site of its page.

  Scenario Outline: On port 4317, a request for "<host>" is let in when <page> sent it
    When a request for "<host>" comes in on port 4317, which <page> sent
    Then it is let in

    Examples:
      | host           | page                              |
      | localhost:4317 | no page                           |
      | 127.0.0.1:4317 | no page                           |
      | [::1]:4317     | no page                           |
      | localhost:4317 | a page of "http://localhost:4317" |
      | localhost:4317 | a page of "http://127.0.0.1:4317" |

  Scenario Outline: <what> is refused
    When a request for "<host>" comes in on port 4317, which <page> sent
    Then it is not let in

    Examples:
      | what                                  | host                            | page                                 |
      | The name of a site that points here   | attacker.example:4317           | no page                              |
      | A name that only begins like this one | localhost.attacker.example:4317 | no page                              |
      | Another port of this machine          | localhost:9999                  | no page                              |
      | This machine with no port             | localhost                       | no page                              |
      | A page of another site                | localhost:4317                  | a page of "https://attacker.example" |
      | A page of another port                | localhost:4317                  | a page of "http://localhost:9999"    |
      | A page that does not say its site     | localhost:4317                  | a page of "null"                     |

  Scenario: One that names no host at all is refused
    When a request that names no host comes in on port 4317
    Then it is not let in

  Scenario: On the port of the web a request need not name the port
    When a request for "localhost" comes in on port 80, which no page sent
    Then it is let in
