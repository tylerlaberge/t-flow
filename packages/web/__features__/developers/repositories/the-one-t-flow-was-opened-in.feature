Feature: The app stays in the repository that T-Flow was opened in

  `t-flow start` opens the app in the repository that it was typed in. The address says so once, as "?in=ledger",
  and the tab of the browser remembers it.

  Rule: The human stays there wherever they go in the app

    Background:
      Given an agent at work on "Rate-limit the events API"
      And quietloop/ledger is on the board too
      And the human has the board open, with T-Flow opened in "ledger"

    Scenario: From view to view
      When the human follows "Flows" in the top bar
      Then the top bar names the repository "quietloop/ledger"

    Scenario: After the page was loaded again, on another view than the first
      Given the human follows "Flows" in the top bar
      When the human loads the page again
      Then the top bar names the repository "quietloop/ledger"

    Scenario: The work of the others keeps the name of its own
      When the human loads the page again
      Then the top bar names the repository "quietloop/ledger"
      And the row "Rate-limit the events API" names the repository "quietloop/switchyard"

  Rule: The address says it once

    Here the app runs by itself, in no browser and with no T-Flow behind it but what the scenario says. A repository
    goes by its folder.

    Background:
      Given an app by itself, with these repositories on the board:
        | folder     | standing | work                      |
        | switchyard | ready    | Rate-limit the events API |
        | ledger     | ready    | Round half to even        |

    Scenario: The repository is taken out of the address, and nothing else is
      When that app is opened at "/work/w1?in=ledger&tab=history"
      Then that app is in "ledger", where the branch "main-of-ledger" is checked out
      And the address of that app is "/work/w1?tab=history"
      And that app has the tab "History" open

    Scenario: One that T-Flow does not know is as good as none
      When that app is opened at "/?in=deleted"
      Then that app is in no repository, and its top bar names none

    Scenario: What T-Flow tells of the board as a whole leaves what the app knows of its own repository
      Given that app is opened at "/?in=ledger"
      When T-Flow tells that app of the board as a whole, where 7 things need the human and no repository is named
      Then that app has 7 things that need the human
      And that app is in "ledger", where the branch "main-of-ledger" is checked out
