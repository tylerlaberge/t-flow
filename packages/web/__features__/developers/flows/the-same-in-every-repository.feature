Feature: The app offers the same flows in every repository

  The human has one set of flows, and it holds for every repository on the board. Which repository is open,
  or picked for new work, changes nothing about them.

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow          | input       | default |
      | Chore         | description |         |
      | From an issue | link        | yes     |
      | From a ticket | link        |         |
    And quietloop/ledger is on the board too

  Rule: Every flow is there to pick, and the default is the same one

    Scenario Outline: The Add work form, with T-Flow opened in "<repository>"
      When the human is in the Add work form, with T-Flow opened in "<repository>"
      Then the form offers these flows:
        | flow          | picked |
        | Chore         | no     |
        | From an issue | yes    |
        | From a ticket | no     |

      Examples:
        | repository |
        | switchyard |
        | ledger     |

    Scenario: The Add work form, before a repository is picked
      When the human is in the Add work form
      Then the form has "Pick a repository" for the repository
      And the form offers these flows:
        | flow          | picked |
        | Chore         | no     |
        | From an issue | yes    |
        | From a ticket | no     |

    Scenario Outline: The empty board, with T-Flow opened in "<repository>"
      When the human has the board open, with T-Flow opened in "<repository>"
      Then the board draws the default flow "From an issue", of "1 stage · 1 gate"

      Examples:
        | repository |
        | switchyard |
        | ledger     |

  Rule: The flow in the form stays, whichever repository the work goes to

    Scenario: The default, when the human picks another repository
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human picks the repository "quietloop/ledger"
      Then the form offers these flows:
        | flow          | picked |
        | Chore         | no     |
        | From an issue | yes    |
        | From a ticket | no     |

    Scenario: One that the human picked, when they pick another repository
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human picked the flow "Chore"
      When the human picks the repository "quietloop/ledger"
      Then the flow "Chore" is still picked

    Scenario: The default is marked as that all the same, when the human picks another flow and repository
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human picked the flow "Chore"
      When the human picks the repository "quietloop/ledger"
      Then the form marks the flow "From an issue" as the default, and no other

    Scenario: One that the human picked, when a link takes the work to another repository
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human picked the flow "From a ticket"
      When the human gives the link "https://github.com/quietloop/ledger/issues/12"
      Then the form has "quietloop/ledger" for the repository
      And the flow "From a ticket" is still picked

    Scenario: The work follows the flow that is shown, in the repository that was picked
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human picked the flow "Chore"
      And the human picked the repository "quietloop/ledger"
      And the human described the work as "Close November"
      When the human starts the work
      Then the row "Close November" contains the words "Chore"
      And there is 1 worktree of "ledger"
