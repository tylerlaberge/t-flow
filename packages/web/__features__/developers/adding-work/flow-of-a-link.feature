Feature: The flow that a link was given to stays, wherever the work goes

  A flow takes a link or a description. The box that a link is typed in is that of one flow, and that flow
  is the one the work follows.

  Each repository is called here by its folder: quietloop/switchyard is in "switchyard", and
  quietloop/ledger in "ledger".

  Background:
    Given these repositories on the board:
      | folder     | repository           | standing |
      | switchyard | quietloop/switchyard | ready    |
      | ledger     | quietloop/ledger     | ready    |

  Scenario: The flow stays, though another is the default, where the link takes the work to a repository
    Given the form offers these flows, by what each takes:
      | flow          | takes       | default |
      | GitHub issue  | description | yes     |
      | From a ticket | link        |         |
    And the form is open, with T-Flow opened in no repository
    And the human picked the flow "From a ticket" for the work
    And the work goes nowhere yet
    When the form is given issue #12 of "quietloop/ledger"
    Then the work goes to "ledger"
    And the work will follow the flow "From a ticket"
    And what the form asks for is a link

  Scenario: With a flow that takes a description, the link says nothing of where the work goes
    Given the form offers these flows, by what each takes:
      | flow         | takes       | default |
      | Quick fix    | link        |         |
      | GitHub issue | description |         |
    And the form was given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
    And the work goes to "ledger"
    When the human picks the flow "GitHub issue" for the work
    Then the work goes to "switchyard"
    And the human is told nothing about the repository
