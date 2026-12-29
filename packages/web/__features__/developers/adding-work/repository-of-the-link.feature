Feature: Work from a link goes to the repository that the link is of

  An issue is in a repository, and its link says which. The Add work form picks that one, wherever
  T-Flow was opened. Here two repositories are on the board: quietloop/switchyard in the folder
  "switchyard", and quietloop/ledger in the folder "ledger".

  Background:
    Given the default flow takes a link
    And quietloop/ledger is on the board too

  Scenario: The form picks the repository of the link
    Given the human is in the Add work form, with T-Flow opened in "switchyard"
    When the human gives the link "https://github.com/quietloop/ledger/issues/12"
    Then the form has "quietloop/ledger" for the repository
    And the form has no note about the repository of the link

  Scenario: The work that is started goes there
    Given the human is in the Add work form, with T-Flow opened in "switchyard"
    And the human gave the link "https://github.com/quietloop/ledger/issues/12"
    When the human starts the work
    Then the row "#12" names the repository "quietloop/ledger"
    And there is 1 worktree of "ledger"
    And there are 0 worktrees of "switchyard"

  Scenario: The form picks it when T-Flow was opened in no repository as well
    Given the human is in the Add work form
    And the form has "Pick a repository" for the repository
    When the human gives the link "https://github.com/quietloop/ledger/issues/12"
    Then the form has "quietloop/ledger" for the repository
    And "Start work" is on

  Scenario: The branch is the one that the work gets there, and it starts from what is checked out there
    Given the branch "develop" is checked out in "ledger"
    And there is a branch "tf/12" in "ledger" already
    And the human is in the Add work form, with T-Flow opened in "switchyard"
    When the human gives the link "https://github.com/quietloop/ledger/issues/12"
    Then the box for the branch says "tf/12-2"
    And the form contains the words "from develop, in a worktree of its own"

  Scenario Outline: The next link counts in place of the one before it: <what>
    Given the human is in the Add work form, with T-Flow opened in "switchyard"
    And the human gave the link "<first>"
    And the form has "<its repository>" for the repository
    When the human gives the link "<next>"
    Then the form shows the link "<name>", and "<site>" beside it
    And the form has "<repository>" for the repository

    Examples:
      | what                            | first                                              | its repository       | next                                               | name    | site   | repository           |
      | back to where T-Flow was opened | https://github.com/quietloop/ledger/issues/12      | quietloop/ledger     | https://github.com/quietloop/switchyard/issues/412 | #412    | GitHub | quietloop/switchyard |
      | on to another repository        | https://github.com/quietloop/switchyard/issues/412 | quietloop/switchyard | https://github.com/quietloop/ledger/issues/12      | #12     | GitHub | quietloop/ledger     |
      | one that names no repository    | https://github.com/quietloop/ledger/issues/12      | quietloop/ledger     | https://acme.atlassian.net/browse/PAY-123          | PAY-123 | Jira   | quietloop/switchyard |

  Scenario: A link that names no repository leaves the one that T-Flow was opened in
    Given the human is in the Add work form, with T-Flow opened in "ledger"
    When the human gives the link "https://acme.atlassian.net/browse/PAY-123"
    Then the form shows the link "PAY-123", and "Jira" beside it
    And the form has "quietloop/ledger" for the repository
    And the form has no note about the repository of the link

  Scenario: The work stays in the copy that T-Flow was opened in, where the repository was cloned twice
    Given quietloop/switchyard was cloned again to the folder "switchyard-for-reviews", which is on the board too
    And the human is in the Add work form, with T-Flow opened in "switchyard-for-reviews"
    When the human gives the link "https://github.com/quietloop/switchyard/issues/412"
    Then the form shows the link "#412", and "GitHub" beside it
    And the form has "quietloop/switchyard · switchyard-for-reviews" for the repository
