Feature: T-Flow finds the repository of a link on the board by its git remotes

  Repositories on the board are called here by the folder that they are in. quietloop/ledger is in
  the folder "ledger", and has the remote git@github.com:quietloop/ledger.git.

  Scenario: It is known by any of its remotes, and by none that only begins like it
    Given the repository "none" on the board, with no remote
    And the repository "other" on the board, with these remotes:
      | remote | address                               |
      | origin | git@github.com:quietloop/ledger-2.git |
    And the repository "fork" on the board, with these remotes:
      | remote | address                                             |
      | origin | git@github.com:dana/ledger.git                      |
      | parent | https://dana:secret@github.com/quietloop/ledger.git |
    When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
    Then the link is of the repository "quietloop/ledger", which on the board is "fork"

  Scenario: It is still known by the remote it had when its folder is gone
    Given quietloop/ledger is on the board too
    And the folder of quietloop/ledger was deleted, and T-Flow has seen that
    When T-Flow is asked about the link "https://github.com/quietloop/ledger/issues/12"
    Then the link is of the repository "quietloop/ledger", which on the board is "ledger"

  Scenario: On a GitLab of your own it is known by its host and its whole path
    Given the repository "ledger" on the board, with these remotes:
      | remote | address                                                 |
      | origin | ssh://git@git.acme.dev:2222/platform/billing/ledger.git |
    When T-Flow is asked about the link "https://git.acme.dev/platform/billing/ledger/-/issues/12"
    Then the link is of the repository "platform/billing/ledger", which on the board is "ledger"

  Scenario: A part of that path is not enough
    Given the repository "ledger" on the board, with these remotes:
      | remote | address                                                 |
      | origin | ssh://git@git.acme.dev:2222/platform/billing/ledger.git |
    When T-Flow is asked about the link "https://git.acme.dev/billing/ledger/-/issues/12"
    Then the link is of the repository "billing/ledger", which is not on the board
