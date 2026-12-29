Feature: The app offers a flow where it is for, and nowhere else

  A flow may name the repositories that it is for. The Flows view shows every flow, and which are for some
  repositories alone. Wherever a flow is picked, only those are there that the repository can follow.

  T-Flow is opened in quietloop/switchyard here.

  Rule: The Flows view shows every flow, and says which repositories it is for

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories         |
        | Close the month | ledger               |
        | Quick fix       | quietloop/switchyard |
        | Chore           |                      |

    Scenario: It names the repositories of a flow that is for some alone
      When the human opens the Flows view
      Then the Flows view has these flows, in this order:
        | Close the month |
        | Quick fix       |
        | Chore           |
      And the Flows view says "Only for ledger" of the flow "Close the month"
      And the Flows view says "Only for quietloop/switchyard" of the flow "Quick fix"
      And the Flows view does not say "Only for" of the flow "Chore"

    Scenario: It says when T-Flow knows no repository of a name: it may be misspelled, or still to come
      When the human opens the Flows view
      Then the Flows view says "T-Flow has not been opened in a repository of this name yet" of the flow "Close the month"
      And the Flows view does not say "T-Flow has not been opened" of the flow "Quick fix"

    Scenario: It no longer says so once that repository is on the board
      Given quietloop/ledger is on the board too
      When the human opens the Flows view
      Then the Flows view says "Only for ledger" of the flow "Close the month"
      And the Flows view does not say "T-Flow has not been opened" of the flow "Close the month"

  Rule: The Add work form offers the flows of the repository that is picked

    Background:
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories         | default |
        | Close the month | ledger               | yes     |
        | Quick fix       | quietloop/switchyard |         |
        | Chore           |                      |         |

    Scenario: The first of them is picked where the default is not for the repository
      When the human is in the Add work form
      Then the form offers these flows:
        | flow      | picked |
        | Quick fix | yes    |
        | Chore     | no     |

    Scenario: Another repository has others
      Given quietloop/ledger is on the board too
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human picks the repository "quietloop/ledger"
      Then the form offers these flows:
        | flow            | picked |
        | Close the month | yes    |
        | Chore           | no     |

    Scenario: The work follows the flow that is shown, in the repository that was picked
      Given quietloop/ledger is on the board too
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human picked the repository "quietloop/ledger"
      And the human described the work as "Close November"
      When the human starts the work
      Then the row "Close November" contains the words "Close the month"
      And there is 1 worktree of "ledger"

  Rule: Where no flow is for the repository, the app says so and starts nothing

    Scenario: The Add work form says so of the repository that is picked
      Given these flows, each with a step of the agent's and then a gate:
        | flow      | repositories         |
        | Quick fix | quietloop/switchyard |
      And quietloop/ledger is on the board too
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human described the work as "Close November"
      When the human picks the repository "quietloop/ledger"
      Then the form contains the words "No flow is for quietloop/ledger yet."
      And "Start work" is off

    Scenario: The empty board says so, and offers to add one, as when there is none at all
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories |
        | Close the month | ledger       |
      When the human opens the board
      Then the page has the heading "No flow for quietloop/switchyard yet."
      And the page has the button "Add a flow"
      And the button "Add work" of the top bar is off
      And the button "Add work" is described as "Add a flow first"

  Rule: What the app says of one flow goes by the repository too

    Scenario: The empty board draws the flow that work here would follow
      Given these flows, each with a step of the agent's and then a gate:
        | flow            | repositories         | default |
        | Close the month | ledger               | yes     |
        | Quick fix       | quietloop/switchyard |         |
      When the human opens the board
      Then the board draws the default flow "Quick fix", of "1 stage · 1 gate"

    Scenario: A flow that Claude wrote for one repository says so before it is added
      Given Claude will write the flow "Bug fix" for "quietloop/switchyard" alone
      And the human is in the Add a flow form
      When the human describes in the form "A bug fix, only for this repository."
      Then the flow in the form says each of these:
        | Only for quietloop/switchyard |
