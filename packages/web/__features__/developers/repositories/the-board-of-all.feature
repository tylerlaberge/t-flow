Feature: The board shows the work of every repository, and each row names its own

  There is one board for all of the human's repositories. T-Flow was started in quietloop/switchyard here, which
  is in the folder "switchyard". Another of theirs is quietloop/ledger, in the folder "ledger".

  Rule: A row names the repository of its work

    Scenario: It does so with one repository on the board too, and says where that is
      Given an agent at work on "Rate-limit the events API"
      When the human opens the board
      Then "In flight" has the row "Rate-limit the events API", which names the repository "quietloop/switchyard"
      And the repository on the row "Rate-limit the events API", when pointed at, says "Works in" and the folder "switchyard"

    Scenario: A row of finished work does so too
      Given work "Fix timezone drift" that was finished
      And the human is on the board
      When the human unfolds "Done today"
      Then "Done today" has the row "Fix timezone drift", which names the repository "quietloop/switchyard"

    Scenario Outline: All work is there when T-Flow is opened in <folder>
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      When the human has the board open, with T-Flow opened in "<folder>"
      Then the top bar names the repository "<name>"
      And "In flight" has the row "Rate-limit the events API", which names the repository "quietloop/switchyard"
      And the repository on the row "Rate-limit the events API", when pointed at, says "Works in" and the folder "switchyard"
      And "In flight" has the row "Round half to even in the trial balance", which names the repository "quietloop/ledger"
      And the repository on the row "Round half to even in the trial balance", when pointed at, says "Works in" and the folder "ledger"

      Examples:
        | folder     | name                 |
        | switchyard | quietloop/switchyard |
        | ledger     | quietloop/ledger     |

    Scenario: All work is there when T-Flow is opened in no repository, and the top bar names none
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      When the human opens the board
      Then "In flight" has the row "Rate-limit the events API", which names the repository "quietloop/switchyard"
      And "In flight" has the row "Round half to even in the trial balance", which names the repository "quietloop/ledger"
      And the top bar names no repository

    Scenario Outline: The names have one color, that of the repository which T-Flow is opened in too: <folder>
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      When the human has the board open, with T-Flow opened in "<folder>"
      Then the rows "Rate-limit the events API" and "Round half to even in the trial balance" name their repositories in one color

      Examples:
        | folder     |
        | switchyard |
        | ledger     |

  Rule: A row of finished work is one line, and has room for the name

    Scenario Outline: Nothing is drawn over anything in a window <width> wide
      Given a window that is <width> wide and 900 high
      And the default flow takes a link
      And work from the link "https://github.com/quietloop/switchyard/issues/412"
      And its agent gave the work the title "Rate-limit the events API per API key"
      And the work came to the step "Run the code-review agent"
      And its agent handed over "Reviewed", with these links:
        | label        | link                                             |
        | pull request | https://github.com/quietloop/switchyard/pull/441 |
      And the rest of the work was done
      And work "Round half to even in the trial balance" in quietloop/ledger, on the flow "Quick fix", that was finished
      And the human is on the board
      When the human unfolds "Done today"
      Then the row "Rate-limit the events API per API key" has these links:
        | link    |
        | #412    |
        | PR #441 |
      And under "Done today", each of these rows shows its repository, and no words on it are drawn over what stands beside them:
        | Rate-limit the events API per API key   |
        | Round half to even in the trial balance |

      Examples:
        | width |
        | 1440  |
        | 1200  |
        | 1000  |

  Rule: What happens in one repository is seen wherever the board is open

    Scenario: The work of a repository that joins the board comes to it without a reload
      Given the human has the board open, with T-Flow opened in "switchyard"
      When the human starts T-Flow in quietloop/ledger, trusts it, and adds the work "Round half to even in the trial balance" there
      Then "In flight" has the row "Round half to even in the trial balance", which names the repository "quietloop/ledger"
