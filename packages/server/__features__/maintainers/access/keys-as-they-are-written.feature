Feature: A key is known by just what was written down of it

  Scenario: A key that was written down and read again is the same key
    Given a key
    When it is written down and read again
    Then the one that was read matches it

  Scenario Outline: It does not match <what>
    Given a key
    Then it does not match <what>

    Examples:
      | what                            |
      | nothing at all                  |
      | itself without its first letter |
      | itself with a space after it    |
      | itself in capital letters       |

  Scenario Outline: No key is read from <what>
    Given a key
    Then no key is read from <what>

    Examples:
      | what                        |
      | an empty text               |
      | its first 20 letters        |
      | itself written twice        |
      | 42 times the letter x       |
      | itself with a line after it |

  Rule: From a key comes another, by which a heavy command asks for its turn

    Scenario: It is the same each time, so that a command that waits is let in by the next server too
      Given a key
      When it is written down and read again
      Then the key for turns of the one that was read is that of the first

    Scenario: It is not taken for the key that it came from
      Given a key
      Then it does not match its key for turns

    Scenario: That of another key is another
      Given a key
      Then its key for turns is not that of another key
