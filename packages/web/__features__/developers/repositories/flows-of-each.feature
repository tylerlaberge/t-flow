Feature: The Add work form goes by the flows of the repository that the work goes to

  A flow may name the repositories that it is for. Here the app runs by itself, in no browser and with no T-Flow
  behind it but what the scenario says. A repository goes by its folder.

  Rule: Where work goes elsewhere, only the flows for that repository count

    Background:
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
        | ledger     | ready    |
      And these flows in that app:
        | flow            | repositories         | default |
        | Close the month | ledger               | yes     |
        | Quick fix       | quietloop/switchyard |         |
        | Chore           |                      |         |
      And that app is opened at "/?in=switchyard"
      And the Add work form of that app is open

    Scenario: The default is followed where it is for the repository, or else the first that is
      Then that form offers these flows:
        | flow      | followed by itself | picked |
        | Quick fix | yes                | yes    |
        | Chore     | no                 | no     |
      When in that form the human picks the repository in "ledger"
      Then that form offers these flows:
        | flow            | followed by itself | picked |
        | Close the month | yes                | yes    |
        | Chore           | no                 | no     |

    Scenario: A flow that the human picked is not taken along to a repository that it is not for
      Given in that form the human picked the flow "Quick fix"
      When in that form the human picks the repository in "ledger"
      Then that form offers these flows:
        | flow            | followed by itself | picked |
        | Close the month | yes                | yes    |
        | Chore           | no                 | no     |

    Scenario: A flow that the human picked is kept where it is for the other repository too
      Given in that form the human picked the flow "Chore"
      When in that form the human picks the repository in "ledger"
      Then that form offers these flows:
        | flow            | followed by itself | picked |
        | Close the month | yes                | no     |
        | Chore           | no                 | yes    |

  Rule: Nothing starts in a repository that no flow is for

    Scenario: The form opens for the sake of the others, and work can start once one of them is picked
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
        | ledger     | ready    |
      And these flows in that app:
        | flow      | repositories         | default |
        | Quick fix | quietloop/switchyard |         |
      And that app is opened at "/?in=ledger"
      And the Add work form of that app is open
      When in that form the human wrote "Close November"
      Then that form says that no flow is for "quietloop/ledger", and not when the work starts
      And it cannot be started from that form
      When in that form the human picks the repository in "switchyard"
      Then that form does not say that a flow is missing
      And it can be started from that form

    Scenario: The form does not open where no repository that takes work has a flow
      Given an app by itself, with these repositories on the board:
        | folder     | standing  |
        | switchyard | ready     |
        | ledger     | not there |
      And these flows in that app:
        | flow            | repositories | default |
        | Close the month | ledger       | yes     |
      When that app is opened at "/?in=switchyard"
      Then the Add work form of that app cannot be opened: "Add a flow first"

  Rule: The Flows view says whom a flow is for, and which of the names T-Flow does not know

    A repository goes by its whole name or by the last part of it, in capitals or not.

    Scenario: A name that T-Flow does not know may be misspelled, or still to come
      Given an app by itself, with these repositories on the board:
        | folder     | standing |
        | switchyard | ready    |
        | ledger     | ready    |
      And these flows in that app:
        | flow            | repositories          | default |
        | Chore           |                       |         |
        | Close the month | Ledger                |         |
        | Close the year  | legder                |         |
        | File the taxes  | ledger, books, me/tax |         |
      When that app is opened at "/"
      Then the Flows view of that app says this:
        | flow            | whom it is for                    | what T-Flow does not know                                             |
        | Chore           |                                   |                                                                       |
        | Close the month | Only for Ledger                   |                                                                       |
        | Close the year  | Only for legder                   | T-Flow has not been opened in a repository of this name yet           |
        | File the taxes  | Only for ledger, books and me/tax | T-Flow has not been opened in a repository called books or me/tax yet |
