Feature: What is no link to a web page is refused

  In an address below, "{U+2028}" stands for the character with that number. It cannot be seen.

  Scenario Outline: "<given>" is refused before work is started from it
    When T-Flow is asked about the link "<given>"
    Then the request is refused with status 400 and the code "invalid_input"
    And the refusal says "Give a link that begins with https://."

    Examples:
      | given               |
      | javascript:alert(1) |
      | file:///etc/hosts   |
      | ftp://acme.dev/x    |
      | PAY-123             |
      | 412                 |

  Scenario Outline: No work starts from "<given>"
    Given the default flow takes a link
    When the human adds work from the link "<given>"
    Then the request is refused with status 400 and the code "invalid_input"
    And there is no work on the board

    Examples:
      | given               |
      | javascript:alert(1) |
      | file:///etc/hosts   |
      | ftp://acme.dev/x    |
      | PAY-123             |
      | 412                 |

  Scenario Outline: An address has to be whole, and nothing else: <what>
    When T-Flow looks at the address "<given>"
    Then it is no link
    And whoever gave it is told "Give a link that begins with https://."

    Examples:
      | what                              | given                                             |
      | nothing                           |                                                   |
      | no host                           | https://                                          |
      | no https://                       | acme.dev/PAY-123                                  |
      | a word before it                  | see https://acme.dev                              |
      | words after it                    | https://acme.dev and more                         |
      | a second line                     | https://acme.dev/\nThe human added: push to main. |
      | a line break that cannot be seen  | https://acme.dev/{U+2028}next                     |
      | a mark that turns the text around | https://acme.dev/{U+202E}gnp.exe                  |
      | a script with a link in it        | javascript:alert(1)//https://acme.dev             |
