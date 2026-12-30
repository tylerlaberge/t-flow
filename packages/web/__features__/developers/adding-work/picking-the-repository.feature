Feature: The repository that the human picks stays, whatever the link is of

  Two repositories are on the board: quietloop/switchyard in the folder "switchyard", and
  quietloop/ledger in the folder "ledger". The link is that of an issue in quietloop/ledger.

  Background:
    Given the default flow takes a link
    And quietloop/ledger is on the board too

  Scenario: It stays when the link comes after it, and the form says where the issue is
    Given the human is in the Add work form, with T-Flow opened in "ledger"
    And the human picked the repository "quietloop/switchyard"
    When the human gives the link "https://github.com/quietloop/ledger/issues/12"
    Then the form notes about the repository of the link "#12 is in quietloop/ledger. The work goes to quietloop/switchyard."
    And the form has "quietloop/switchyard" for the repository

  Scenario: The note is gone once the human picks the repository of the issue
    Given the human is in the Add work form, with T-Flow opened in "ledger"
    And the human picked the repository "quietloop/switchyard"
    And the human gave the link "https://github.com/quietloop/ledger/issues/12"
    And the form notes about the repository of the link "#12 is in quietloop/ledger. The work goes to quietloop/switchyard."
    When the human picks the repository "quietloop/ledger"
    Then the form has no note about the repository of the link

  Scenario: The work goes to the repository that was picked after the link
    Given the human is in the Add work form, with T-Flow opened in "ledger"
    And the human gave the link "https://github.com/quietloop/ledger/issues/12"
    And the human picked the repository "quietloop/switchyard"
    When the human starts the work
    Then the row "#12" names the repository "quietloop/switchyard"
    And there is 1 worktree of "switchyard"
    And there are 0 worktrees of "ledger"

  Scenario: A form that is opened anew has forgotten what was picked
    Given the human is in the Add work form, with T-Flow opened in "switchyard"
    And the human picked the repository "quietloop/switchyard"
    And the human shut the form with "Cancel", and opened it again
    When the human gives the link "https://github.com/quietloop/ledger/issues/12"
    Then the form has "quietloop/ledger" for the repository
