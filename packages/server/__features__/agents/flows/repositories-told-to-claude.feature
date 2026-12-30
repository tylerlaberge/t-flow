Feature: What Claude is told of repositories when it writes a flow

  A flow may be for some repositories alone. Claude writes it so when the human describes it so.

  Scenario: How a flow names repositories, only when to do so, and which one the human is in
    Given Claude will write the flow "Bug fix"
    When the human describes the flow "A bug fix, only for this repository."
    Then what Claude was asked last contains each of these:
      | repositories: [                                       |
      | Name repositories only when the description does      |
      | The person is in the repository quietloop/switchyard. |

  Rule: The human is in the repository that they ask from

    Scenario: Where there are several, Claude is told of that one
      Given quietloop/ledger is on the board too
      And Claude will write the flow "Bug fix"
      When the human describes a flow in "ledger"
      Then what Claude was asked last contains "The person is in the repository quietloop/ledger."

    Scenario: One that the human does not trust yet is not named: somebody else may have chosen its name
      Given quietloop/ledger is on the board too, and not trusted yet
      And Claude will write the flow "Bug fix"
      When the human describes a flow in "ledger"
      Then what Claude was asked last does not contain "The person is in the repository"
