Feature: The flow that a link was given to stays, wherever the work goes

  A flow may be for some repositories alone, and takes a link or a description. The box that a link is
  typed in is that of one flow, and that flow is the one the work follows.

  Each repository is called here by its folder: quietloop/switchyard is in "switchyard", and
  quietloop/ledger in "ledger".

  Background:
    Given these repositories on the board:
      | folder     | repository           | standing |
      | switchyard | quietloop/switchyard | ready    |
      | ledger     | quietloop/ledger     | ready    |

  Scenario: The flow stays, though another is the default where the issue is
    Given the form offers these flows, each for one repository or for all:
      | flow         | takes       | for    | default |
      | GitHub issue | description | ledger | yes     |
      | Quick fix    | link        | all    |         |
    When the form is given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
    Then the work goes to "ledger"
    And the work will follow the flow "Quick fix"
    And what the form asks for is a link

  Scenario: With a flow that takes a description, the link says nothing of where the work goes
    Given the form offers these flows, each for one repository or for all:
      | flow         | takes       | for | default |
      | Quick fix    | link        | all |         |
      | GitHub issue | description | all |         |
    And the form was given issue #12 of "quietloop/ledger", with T-Flow opened in "switchyard"
    And the work goes to "ledger"
    When the human picks the flow "GitHub issue" for the work
    Then the work goes to "switchyard"
    And the human is told nothing about the repository

  Scenario: The flow of the box counts, though the human picked another for a repository before
    Given the form offers these flows, each for one repository or for all:
      | flow         | takes       | for        | default |
      | GitHub issue | description | switchyard |         |
      | Quick fix    | link        | ledger     |         |
    And the form is open, with T-Flow opened in no repository
    And the human picked the flow "GitHub issue" for the work
    And the human picked "ledger" for the work
    And what the form asks for is a link
    When the form is given issue #12 of "quietloop/switchyard"
    Then the human is told "#12 is in quietloop/switchyard. The work goes to quietloop/ledger."
