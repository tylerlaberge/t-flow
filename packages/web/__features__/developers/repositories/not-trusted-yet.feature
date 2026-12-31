Feature: A repository that is not trusted yet can wait, while there is another

  With no other repository on the board, the question whether the human trusts this one stands before everything
  else. With others there is a board to go on with, so the question can be left for later.

  T-Flow was started in quietloop/switchyard, which the human trusts. quietloop/ledger is another repository, in the
  folder "ledger". One that they trusted is to be trusted once more after its folder was moved.

  Rule: The app asks when T-Flow is opened there, and the human may answer later

    Background:
      Given an agent at work on "Rate-limit the events API"
      And quietloop/ledger is on the board too, and not trusted yet
      And the human has the board open, with T-Flow opened in "ledger"

    Scenario: It asks about the repository that T-Flow is opened in
      Then the question says "Agents will work in quietloop/ledger"
      And the question says "Nothing runs in it until you trust it."

    Scenario: "Not now" leaves the human their board, and the repository as it was
      Given the question says "Agents will work in quietloop/ledger"
      When the human leaves the question of trust for later
      Then the question of trust is shut
      And the row "Rate-limit the events API" names the repository "quietloop/switchyard"
      And T-Flow has these repositories on the board:
        | repository           | how it stands |
        | quietloop/switchyard | ready         |
        | quietloop/ledger     | not trusted   |

    Scenario: "Not trusted yet" is in the top bar once it does not ask any more, and not before
      Given the question says "Agents will work in quietloop/ledger"
      And the top bar has no button "Not trusted yet"
      When the human leaves the question of trust for later
      Then the top bar has the button "Not trusted yet"

    Scenario: "Not trusted yet" in the top bar asks again
      Given the human left the question of trust for later
      When the human presses "Not trusted yet"
      Then the question says "Agents will work in quietloop/ledger"

  Rule: From another repository the app does not ask by itself, and the work waits

    Background:
      Given an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      And work "Drop the unused currency table" in quietloop/ledger, on the flow "Quick fix", that was finished
      And work "Close November" in quietloop/ledger that waits at the gate "Approve the plan"
      And the human moved the folder of quietloop/ledger to "moved/ledger", opened T-Flow there, and does not trust it there yet
      And the human has the board open, with T-Flow opened in "switchyard"

    Scenario: Its work is on hold, and none of it counts as waiting on the human
      Then the board shows under "On hold", from the top:
        | Round half to even in the trial balance |
        | Close November                          |
      And the row "Round half to even in the trial balance" contains the words "You have not trusted this repository yet"
      And the pill in the top bar says "All clear"
      And the app does not ask whether the human trusts the repository

    Scenario: The row of its work has a button that asks about that repository
      When the human presses "Trust…" on the row "Round half to even in the trial balance"
      Then the question says "Agents will work in quietloop/ledger"

    Scenario: Its work goes on once the human trusts it
      When the human presses "Trust…" on the row "Round half to even in the trial balance"
      And the human answers that they trust the repository
      Then the question of trust is shut
      And "In flight" has the row "Round half to even in the trial balance", which says "Agent"
      And the row "Round half to even in the trial balance" contains the words "Resumed"
      And "Needs you" has the row "Close November", which says "You"
      And the pill in the top bar says "1 needs you"
      And T-Flow has these repositories on the board:
        | repository           | how it stands |
        | quietloop/switchyard | ready         |
        | quietloop/ledger     | ready         |
