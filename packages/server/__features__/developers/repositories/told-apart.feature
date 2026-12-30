Feature: Repositories on the board are told apart

  Each has an id, by which the address of the app and every request name it: the name of its folder, or that and
  a number. Here T-Flow runs in quietloop/switchyard. A folder is named from the one that they are all in.

  Scenario: T-Flow says of each what it is called, where it is, and whether agents may run there
    Given quietloop/ledger is on the board too
    Then these repositories are on the board, in this order:
      | id         | name                 | folder     | how it stands |
      | switchyard | quietloop/switchyard | switchyard | ready         |
      | ledger     | quietloop/ledger     | ledger     | ready         |

  Scenario: Two whose folders have the same name get two ids
    When T-Flow is opened in another repository, in the folder "forks/switchyard"
    Then these repositories are on the board, in this order:
      | id           | name                 | folder           | how it stands |
      | switchyard   | quietloop/switchyard | switchyard       | ready         |
      | switchyard-2 | quietloop/switchyard | forks/switchyard | not trusted   |

  Scenario: One remote that was cloned twice is two repositories, each with its own work
    Given every branch of quietloop/switchyard was pushed
    And the human cloned it a second time into "switchyard-for-reviews", opened T-Flow there and trusts it
    And an agent at work on "Rate-limit the events API"
    When the human adds the work "Review the retry queue" in "switchyard-for-reviews", and names no flow
    Then the board has the work of these repositories, in this order:
      | work                      | repository             |
      | Rate-limit the events API | switchyard             |
      | Review the retry queue    | switchyard-for-reviews |
    And quietloop/switchyard has no branch for the work

  Scenario: T-Flow says of each whether it can have worktrees yet
    Given T-Flow runs
    When the human types "t-flow start --no-open" in the repository "empty"
    Then T-Flow says this of git in each repository:
      | id         | is well | and says                                             |
      | switchyard | yes     | git worktrees ready                                  |
      | empty      | no      | git worktrees need a first commit in this repository |
