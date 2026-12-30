Feature: Work in any repository can follow any flow

  The human has one set of flows with one default, for every repository on the board.

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow            | default |
      | Close the month |         |
      | Quick fix       | yes     |
    And quietloop/ledger is on the board too

  Scenario Outline: Work in "<repository>" that names no flow follows the default
    When the human adds the work "Tidy up" in "<repository>", and names no flow
    Then the work is in "<repository>", on the flow "Quick fix"

    Examples:
      | repository |
      | switchyard |
      | ledger     |

  Scenario Outline: Work in "<repository>" can follow another flow than the default
    When the human adds the work "Close November" in "<repository>" to the flow "Close the month"
    Then the work is in "<repository>", on the flow "Close the month"

    Examples:
      | repository |
      | switchyard |
      | ledger     |
