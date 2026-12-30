Feature: The human starts work from a link

  The form asks for a link where the flow takes one. T-Flow tells from the address alone what it
  leads to, and leaves the reading to the agent.

  Background:
    Given the default flow takes a link
    And the human is in the Add work form

  Scenario: The form says what the ticket is, and that the agent will read it and name the work
    When the human gives the link "https://acme.atlassian.net/browse/PAY-123"
    Then the form shows the link "PAY-123", and "Jira" beside it
    And the form says under the link "Your agent reads it when it starts, and gives the work its title."
    And the box for the branch says "tf/pay-123"
    And "Start work" is on

  Scenario: The work is on the board under the name of the ticket, with its link
    Given the human gave the link "https://acme.atlassian.net/browse/PAY-123"
    When the human starts the work
    Then "In flight" has the row "PAY-123", which says "Agent"
    And the row "PAY-123" has these links:
      | link    | leads to                                  |
      | PAY-123 | https://acme.atlassian.net/browse/PAY-123 |

  Scenario: A link to any other page will do
    Given the human gave the link "https://linear.app/acme/issue/ENG-42"
    And the form shows the link "linear.app", and nothing beside it
    When the human starts the work
    Then "In flight" has the row "linear.app/acme/issue/ENG-42", which says "Agent"
    And the row "linear.app/acme/issue/ENG-42" has these links:
      | link       | leads to                             |
      | linear.app | https://linear.app/acme/issue/ENG-42 |

  Scenario: What is no link is refused as it is typed
    When the human gives the link "PAY-123"
    Then the form says that the link will not do: "Give a link that begins with https://."
    And "Start work" is off

  Scenario: A link that a browser can make nothing of, though the server can, is taken as well
    # No browser takes a digit before a Hebrew letter in the name of a host.
    When the human gives the link "https://1א.dev/spec"
    Then the form shows the link "xn--1-0hc.dev", and "1א.dev" beside it
    And "Start work" is on
