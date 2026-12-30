Feature: An agent that has read the link gives the work its title

  The human finds the work on the board by its title. Until the agent has given it one, the work is
  called what the link is.

  In a title below, "{U+200B}" stands for the character with that number. It cannot be seen as it is.

  Background:
    Given the default flow takes a link
    And work from the link "https://acme.atlassian.net/browse/PAY-123"
    And the work is called "PAY-123"

  Scenario: The work is called what its agent says
    When its agent gives the work the title "Refund a payment twice"
    Then the work is called "Refund a payment twice"

  Scenario: Neither its link nor its branch changes, which the agent works on by then
    When its agent gives the work the title "Refund a payment twice"
    Then the links of the work are:
      | name    |
      | PAY-123 |
    And the work is on the branch "tf/pay-123"

  Scenario: The agent can give it another title, once it knows better
    Given its agent gave the work the title "Refund a payment twice"
    When its agent gives the work the title "Refuse to refund a payment twice"
    Then the work is called "Refuse to refund a payment twice"

  Scenario: The title is kept when the server restarts
    Given its agent gave the work the title "Refund a payment twice"
    When T-Flow restarts
    Then the work is called "Refund a payment twice"

  Rule: A title is one line of at most 100 characters

    Scenario: What cannot be seen in it, and the space around it, is left out
      When its agent gives the work a title written as "  Refund a{U+200B} payment{U+0009}twice "
      Then the work is called "Refund a payment twice"

    Scenario: A title of 100 characters will do, however each of them is stored
      When its agent gives the work a title of 100 times "💸"
      Then the work is called 100 times "💸"

    Scenario: A title of 101 characters is refused, and the work is called what it was
      When its agent gives the work a title of 101 times "💸"
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says "A title has at most 100 characters, and this has 101."
      And the work is called "PAY-123"

    Scenario Outline: <what> is refused, and the work is called what it was
      When its agent gives the work a title written as <title>
      Then the request is refused with status 400 and the code "invalid_input"
      And the refusal says "<why>"
      And the work is called "PAY-123"

      Examples:
        | what                             | title                                                                                                                     | why                                                   |
        | Nothing                          | ""                                                                                                                        | A title says what is to be done.                      |
        | A title of spaces                | "   "                                                                                                                     | A title says what is to be done.                      |
        | A title of spaces and a tab      | " {U+0009} "                                                                                                              | A title says what is to be done.                      |
        | A title that cannot be seen      | "{U+200B}"                                                                                                                | A title says what is to be done.                      |
        | A title of two lines             | "One\nTwo"                                                                                                                | A title is one line: say in it what is to be done.    |
        | A line break that cannot be seen | "One{U+2028}Two"                                                                                                          | A title is one line: say in it what is to be done.    |
        | A title with a second line       | "Refund a payment twice\nand then some"                                                                                   | A title is one line: say in it what is to be done.    |
        | A sentence of 118 characters     | "Refund a payment Refund a payment Refund a payment Refund a payment Refund a payment Refund a payment Refund a payment " | A title has at most 100 characters, and this has 118. |
