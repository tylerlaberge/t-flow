Feature: A request for permission cuts only a long text that would go into a file

  The human reads how much is left out. A command is never cut, and neither is what a tool that T-Flow does not
  know is sent: something bad could be at the end.

  Background:
    Given a Claude agent at work, under the setting "permissions: ask"

  Scenario: A text of 20,345 characters
    When it wants to write 20345 characters into a file
    Then the human reads the first 20000 characters of what it puts in, and that there are 345 more

  Scenario: What an edit takes out does not push what it puts in out of sight
    When it wants to put "on: push" in the place of 50000 characters of a file
    Then the human reads the first 20000 characters of what it takes out, and that there are 30000 more
    And the human reads all of what it puts in: "on: push"

  Scenario Outline: However long it is, <what> is shown to its end
    When it calls the tool "<tool>" with 50000 characters in the field "<field>", and then "<end>"
    Then the human reads all 50000 characters, and "<end>" after them

    Examples:
      | what                                 | tool            | field   | end  |
      | a command                            | Bash            | command | rm x |
      | what a tool it does not know is sent | mcp__notes__add | long    | rm x |
