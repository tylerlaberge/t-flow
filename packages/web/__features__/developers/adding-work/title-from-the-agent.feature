Feature: The app shows the title that an agent gives its work, as the human looks

  Work from a link is called what the link is until its agent has read it and named the work.

  Background:
    Given the default flow takes a link
    And work from the link "https://acme.atlassian.net/browse/PAY-123"

  Scenario: Its row on the board takes the title, and keeps the link
    Given the human is on the board
    And "In flight" has the row "PAY-123", which says "Agent"
    When its agent gives the work the title "Refund a payment twice"
    Then "In flight" has the row "Refund a payment twice", which says "Agent"
    And the row "Refund a payment twice" has these links:
      | link    | leads to                                  |
      | PAY-123 | https://acme.atlassian.net/browse/PAY-123 |
    And the board has no row "PAY-123"

  Scenario: Its page takes the title, and keeps the link
    Given the human is on the page of "PAY-123"
    And the heading of the page is "PAY-123"
    When its agent gives the work the title "Refund a payment twice"
    Then the heading of the page is "Refund a payment twice"
    And the head of the page has these links:
      | PAY-123 |
