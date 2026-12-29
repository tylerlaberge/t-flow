Feature: Where the repository of the link takes no work, nothing starts until the human says where

  The form then says why, and picks no repository: work never starts in another one because the right
  one was missing. T-Flow was started in quietloop/switchyard, in the folder "switchyard". The link is
  that of an issue in quietloop/ledger.

  Rule: A repository that is not on the board can be added from the form

    Background:
      Given the default flow takes a link
      And quietloop/ledger is in the folder "ledger" beside "switchyard", and not on the board
      And the human is in the Add work form

    Scenario: The form says so, and picks none
      Given the form has "quietloop/switchyard" for the repository
      When the human gives the link "https://github.com/quietloop/ledger/issues/12"
      Then the form notes about the repository of the link "#12 is in quietloop/ledger, which is not on your board."
      And the form has "Pick a repository" for the repository
      And "Start work" is off

    Scenario: The human may pick another repository
      Given the human gave the link "https://github.com/quietloop/ledger/issues/12"
      And the form has "Pick a repository" for the repository
      And "Start work" is off
      When the human picks the repository "quietloop/switchyard"
      Then "Start work" is on
      And there is no work on the board

    Scenario: The form offers to add it, and looks for it next to the repository that T-Flow is in
      Given the human gave the link "https://github.com/quietloop/ledger/issues/12"
      When the human presses "Add it…" beside the note
      Then the human is asked for the folder of a repository, and "ledger" beside "switchyard" is filled in

    Scenario: Once it is added and trusted, the form goes on from there, with the link still in it
      Given the human gave the link "https://github.com/quietloop/ledger/issues/12"
      And the human pressed "Add it…" beside the note
      When the human adds the repository in the folder that is filled in, and trusts it
      Then the form has "quietloop/ledger" for the repository
      And the form has no note about the repository of the link
      And the box for the link says "https://github.com/quietloop/ledger/issues/12"

    Scenario: The work can then be started there
      Given the human gave the link "https://github.com/quietloop/ledger/issues/12"
      And the human pressed "Add it…" beside the note
      And the human added the repository in the folder that is filled in, and trusted it
      And the form has "quietloop/ledger" for the repository
      When the human starts the work
      Then the row "#12" names the repository "quietloop/ledger"
      And there is 1 worktree of "ledger"

  Rule: A repository on the board may take no work now

    Scenario: One that is not trusted yet: the form says so, and offers to ask
      Given the default flow takes a link
      And quietloop/ledger is on the board too, and not trusted yet
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human gives the link "https://github.com/quietloop/ledger/issues/12"
      Then the form notes about the repository of the link "#12 is in quietloop/ledger, which you have not trusted yet."
      And the form has "Pick a repository" for the repository
      And the button "Trust…" is beside the note

    Scenario: Once the human trusts it, the work can go there, with the link still in the form
      Given the default flow takes a link
      And quietloop/ledger is on the board too, and not trusted yet
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      And the human gave the link "https://github.com/quietloop/ledger/issues/12"
      When the human presses "Trust…" beside the note, and trusts the repository
      Then the form has "quietloop/ledger" for the repository
      And the box for the link says "https://github.com/quietloop/ledger/issues/12"

    Scenario: One whose folder is gone: the form says where it is missing
      Given the default flow takes a link
      And quietloop/ledger is on the board too
      And the folder of quietloop/ledger was deleted, and T-Flow has seen that
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human gives the link "https://github.com/quietloop/ledger/issues/12"
      Then the form notes about the repository of the link "#12 is in quietloop/ledger, which is not at {folder} now.", with the folder of quietloop/ledger for {folder}
      And "Start work" is off

    Scenario: One that the flow is not for: the form says so, and keeps the flow and the link
      Given these flows, each with a step of the agent's and then a gate:
        | flow    | input       | repositories | default |
        | Issue   | link        | switchyard   | yes     |
        | One-off | description |              |         |
      And quietloop/ledger is on the board too
      And the human is in the Add work form, with T-Flow opened in "switchyard"
      When the human gives the link "https://github.com/quietloop/ledger/issues/12"
      Then the form notes about the repository of the link "#12 is in quietloop/ledger, and the flow Issue is not for that repository."
      And the form has "Pick a repository" for the repository
      And the flow "Issue" is still picked
      And the box for the link says "https://github.com/quietloop/ledger/issues/12"
      And "Start work" is off
