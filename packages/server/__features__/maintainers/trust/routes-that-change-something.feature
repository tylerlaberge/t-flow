Feature: No request changes anything unless T-Flow knows which repository it is about

  Before a request changes something, T-Flow asks whether the human trusts the repository that it is about. So
  each address where something can be changed says what about. One that did not would be guarded by nobody.

  Scenario Outline: T-Flow does not start with an address that does not say so: <method>
    Given an address "/api/new" where <method> changes something, which does not say what about
    When a server starts with that
    Then it does not start, and names "/api/new"

    Examples:
      | method |
      | POST   |
      | DELETE |

  Scenario: It starts with one that says so
    Given an address "/api/new" where POST changes something, and which says that it is about work
    When a server starts with that
    Then it starts

  Scenario: One where something can only be read need not say so
    Given an address "/api/old" where something can only be read, which does not say what about
    When a server starts with that
    Then it starts
