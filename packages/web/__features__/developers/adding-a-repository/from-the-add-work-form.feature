Feature: The human adds a repository from the Add work form

  The form always says which repository the work goes to. One that is not on the board yet is added from there: the
  human says which folder it is in, and whether they trust it, and is back in the form with that repository picked.

  T-Flow was started in quietloop/switchyard, in the folder "switchyard". quietloop/ledger is another repository on
  this machine, in the folder "ledger" beside it.

  Rule: The form asks for the folder of the repository

    Scenario: With one repository on the board, the form names it and offers to add another
      When the human is in the Add work form
      Then the form has "quietloop/switchyard" for the repository
      And the form offers these repositories, in this order:
        | quietloop/switchyard |
      And the form has the button "Add a repository…"

    Scenario: The box for the folder begins with where the repository is that T-Flow is opened in
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human presses "Add a repository…" in the form
      Then the human is asked for a folder, and the one that "switchyard" is in is filled in, with a slash after it
      And the cursor is in the box for the folder
      And under that box it says "T-Flow asks whether you trust it before any agent runs there."

  Rule: The work goes to the repository that was added

    Scenario: The human is asked first whether they trust it
      Given quietloop/ledger is in the folder "ledger" beside "switchyard", and not on the board
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human adds the repository in "ledger" from the form
      Then the question of trust is about "quietloop/ledger", in the folder "ledger"

    Scenario: Once they do, the form has it picked, with what was written there
      Given quietloop/ledger is in the folder "ledger" beside "switchyard", and not on the board
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human described the work as "Round half to even in the trial balance"
      And the human added the repository in "ledger" from the form
      When the human answers that they trust the repository
      Then the question of trust is shut
      And the form has "quietloop/ledger" for the repository
      And the box "Describe the work" of the form says "Round half to even in the trial balance"
      And the top bar names the repository "quietloop/switchyard"

    Scenario: The work is started there, and nowhere else
      Given quietloop/ledger is in the folder "ledger" beside "switchyard", and not on the board
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human described the work as "Round half to even in the trial balance"
      And the human added the repository in "ledger" from the form
      And the human answers that they trust the repository
      And the form has "quietloop/ledger" for the repository
      When the human starts the work
      Then the row "Round half to even in the trial balance" names the repository "quietloop/ledger"
      And there is 1 worktree of "ledger"
      And there are 0 worktrees of "switchyard"

    Scenario: One that is on the board already, and trusted, is picked at once
      Given quietloop/ledger is on the board too
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human adds the repository in "ledger" from the form
      Then the form has "quietloop/ledger" for the repository
      And the app does not ask whether the human trusts the repository
      And the form offers these repositories, in this order:
        | quietloop/switchyard |
        | quietloop/ledger     |

  Rule: A folder that is not taken stays in the box, with the reason

    Scenario: It is in no repository
      Given a folder "plain" beside "switchyard", which is in no repository
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human adds the repository in "plain" from the form
      Then the folder "plain" is not taken: "{folder} is not a git repository"
      And the folder "plain" is still in the box

    Scenario: The human puts it right in the same box
      Given a folder "plain" beside "switchyard", which is in no repository
      And quietloop/ledger is in the folder "ledger" beside "switchyard", and not on the board
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human added the repository in "plain" from the form
      And the folder "plain" is not taken: "{folder} is not a git repository"
      When the human gives the folder "ledger" in its place
      Then the question of trust is about "quietloop/ledger", in the folder "ledger"

  Rule: The human may leave it, and the form is as it was

    Scenario: "Cancel" adds nothing
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human described the work as "Round half to even in the trial balance"
      And the human presses "Add a repository…" in the form
      When the human presses "Cancel" where they are asked for the folder
      Then the human is asked for no folder any more
      And the box "Describe the work" of the form says "Round half to even in the trial balance"
      And the form has "quietloop/switchyard" for the repository
      And T-Flow has these repositories on the board:
        | repository           | how it stands |
        | quietloop/switchyard | ready         |

    Scenario: The Escape key shuts the question for the folder alone, and the form after that
      Given the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human described the work as "Round half to even in the trial balance"
      And the human presses "Add a repository…" in the form
      And the cursor is in the box for the folder
      When the human presses the key "Escape"
      Then the human is asked for no folder any more
      And the Add work form is open
      And the box "Describe the work" of the form says "Round half to even in the trial balance"
      When the human presses the key "Escape"
      Then the Add work form is shut

    Scenario: "Not now" leaves the repository on the board, not trusted, and the work where it was
      Given quietloop/ledger is in the folder "ledger" beside "switchyard", and not on the board
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human described the work as "Round half to even in the trial balance"
      And the human added the repository in "ledger" from the form
      And the question of trust is about "quietloop/ledger", in the folder "ledger"
      When the human leaves the question of trust for later
      Then the question of trust is shut
      And the box "Describe the work" of the form says "Round half to even in the trial balance"
      And the form has "quietloop/switchyard" for the repository
      And the form offers these repositories, in this order:
        | quietloop/switchyard |
      And T-Flow has these repositories on the board:
        | repository           | how it stands |
        | quietloop/switchyard | ready         |
        | quietloop/ledger     | not trusted   |
