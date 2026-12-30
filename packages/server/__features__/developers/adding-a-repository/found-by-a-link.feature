Feature: Work can start in the repository that its link is of

  The link of an issue says which repository the issue is in. T-Flow finds that one on the board by its remotes,
  whether it was put there by a command or by its folder. Repositories on the board are called here by the
  folder that they are in.

  Scenario Outline: It is told of <what>
    Given quietloop/ledger is on the board too
    When T-Flow is asked about the link "<link>"
    Then the link is of the repository "quietloop/ledger", which on the board is "ledger"

    Examples:
      | what                        | link                                              |
      | an issue on GitHub          | https://github.com/quietloop/ledger/issues/12     |
      | the files of a pull request | https://github.com/quietloop/ledger/pull/40/files |

  Scenario Outline: It is found by its remote: <what>
    Given a repository that the human added by its folder "ledger" and trusts, with the remote "<remote>"
    When T-Flow is asked about the link "<link>"
    Then the link is of the repository "<name>", which on the board is "ledger"

    Examples:
      | what                                           | remote                                                  | link                                                             | name                    |
      | by ssh, as git clone writes it                 | git@github.com:quietloop/ledger.git                     | https://github.com/quietloop/ledger/issues/12                    | quietloop/ledger        |
      | by https, without .git                         | https://github.com/quietloop/ledger                     | https://github.com/quietloop/ledger/issues/12                    | quietloop/ledger        |
      | by https with a user, in other letters         | https://dana@github.com/Quietloop/Ledger.git            | https://github.com/quietloop/ledger/issues/12                    | quietloop/ledger        |
      | on a GitLab of your own, in a group of a group | git@git.acme.dev:platform/billing/ledger.git            | https://git.acme.dev/platform/billing/ledger/-/issues/12         | platform/billing/ledger |
      | on that GitLab, with a port for ssh            | ssh://git@git.acme.dev:2222/platform/billing/ledger.git | https://git.acme.dev/platform/billing/ledger/-/merge_requests/34 | platform/billing/ledger |

  Scenario: A fork is found too, when it has the repository for another remote
    Given the repository "ledger" on the board, with these remotes:
      | remote   | address                                 |
      | origin   | git@github.com:dana/ledger.git          |
      | upstream | https://github.com/quietloop/ledger.git |
    When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
    Then the link is of the repository "quietloop/ledger", which on the board is "ledger"

  Scenario: Each copy is found of a repository that was cloned twice
    Given the repository "ledger" on the board, with these remotes:
      | remote | address                             |
      | origin | git@github.com:quietloop/ledger.git |
    And the repository "ledger-for-reviews" on the board, with these remotes:
      | remote | address                             |
      | origin | git@github.com:quietloop/ledger.git |
    When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
    Then the link is of the repository "quietloop/ledger", which on the board is both "ledger" and "ledger-for-reviews"

  Scenario: One that is not on the board is told by the name that it has there
    When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
    Then the link is of the repository "quietloop/ledger", which is not on the board

  Scenario: One with the same name on another site is not taken for it
    Given the repository "ledger" on the board, with these remotes:
      | remote | address                             |
      | origin | git@gitlab.com:quietloop/ledger.git |
    When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
    Then the link is of the repository "quietloop/ledger", which is not on the board

  Scenario Outline: <what> is of no repository that T-Flow could tell
    When T-Flow is asked about the link "<link>"
    Then the link does not say which repository it is of

    Examples:
      | what           | link                                      |
      | A Jira ticket  | https://acme.atlassian.net/browse/PAY-123 |
      | Any other page | https://linear.app/acme/issue/ENG-42      |

  Rule: Before the human has said where the work goes, it gets the branch that it would have in the repository of its link

    Background:
      Given quietloop/ledger is on the board too

    Scenario: That is one which is still free there
      Given there is a branch "tf/12" already in quietloop/ledger
      When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
      Then its work would be called "#12", and be on the branch "tf/12-2"

    Scenario: It has none yet when it is of no repository on the board
      When T-Flow is asked about the link "https://acme.atlassian.net/browse/PAY-123"
      Then its work would be called "PAY-123", and have no branch yet
