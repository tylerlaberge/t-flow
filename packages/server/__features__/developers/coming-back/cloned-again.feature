Feature: A repository that was deleted and cloned again goes on as the one it was, if the human says so

  The human deletes their copy of a repository, and clones it again. Its work is still on the board, and can go
  on in the new copy. But whoever made a copy can have it name any remote that they like. So T-Flow asks
  whether it is the one that the human had, and until they answer nothing of that one is touched.

  Here quietloop/switchyard was in the folder "switchyard". Every folder is named from the one that they are
  all in, and T-Flow puts the worktrees of a repository inside of it.

  Background:
    Given the settings leave the worktrees where T-Flow puts them by itself

  Rule: T-Flow asks whether the new copy is the one that the human had

    Scenario Outline: Cloned again <where>, it is not trusted, and its work is left alone until the human answers
      Given an agent at work on "Rate-limit the events API"
      And every branch of quietloop/switchyard was pushed
      When the human deletes their copy, clones it again into "<folder>" and starts T-Flow there
      Then T-Flow asks whether the new copy is this repository of the board:
        | its id               | switchyard           |
        | its name             | quietloop/switchyard |
        | the folder it was in | switchyard           |
        | its unfinished work  | 1                    |
      And the new copy is not trusted
      And the work is now working
      And the work does not say that it was taken up again
      When the human adds work in the new copy
      Then the request is refused with status 403 and the code "not_trusted"

      Examples:
        | where             | folder          |
        | at the same place | switchyard      |
        | somewhere else    | work/switchyard |

    Scenario: It is known however the address of its remote is written
      Given an agent at work on "Rate-limit the events API"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy
      And the human cloned it again into "work/switchyard"
      And the remote of the new copy is "https://github.com/quietloop/switchyard", where it was "git@github.com:quietloop/switchyard.git"
      When T-Flow is started in the new copy
      Then T-Flow asks whether the new copy is "switchyard" of the board

    Scenario: It is known by its place when neither copy has a remote
      Given the remote of quietloop/switchyard was taken away, and T-Flow restarted
      And an agent at work on "Rate-limit the events API"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy
      And the human cloned it again into "switchyard"
      And the new copy has no remote
      When T-Flow is started in the new copy
      Then T-Flow asks whether the new copy is "switchyard" of the board

  Rule: The human answers

    Scenario Outline: Cloned again <where>, it is the one it was once the human says so, with all of its work
      Given work "Bump Node to 22" that is done
      And the human attached the file "vitest-dlq.log"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "<folder>" and started T-Flow there
      When the human says that the new copy is the one they had
      Then these repositories are on the board, in this order:
        | id         | name                 | folder   | how it stands |
        | switchyard | quietloop/switchyard | <folder> | ready         |
      And the work is now done
      And the work is of the repository "switchyard"
      And the session of the work says just what it said before
      And the file "vitest-dlq.log" of the work can still be fetched
      When the human adds work described as "Write a greeting"
      Then its worktree is the only one of the new copy

      Examples:
        | where             | folder          |
        | at the same place | switchyard      |
        | somewhere else    | work/switchyard |

    Scenario: It is another one if the human says that instead, and the work of the old one stays where it was
      Given an agent at work on "Rate-limit the events API"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "switchyard" and started T-Flow there
      When the human says that the new copy is another repository, which they trust
      Then these repositories are on the board, in this order:
        | id           | name                 | folder     | how it stands |
        | switchyard   | quietloop/switchyard | switchyard | not there     |
        | switchyard-2 | quietloop/switchyard | switchyard | ready         |
      And the work is of the repository "switchyard"
      And the work does not say that it was taken up again

  Rule: A new copy is not taken for a repository that it cannot be

    Background:
      Given an agent at work on "Rate-limit the events API"
      And every branch of quietloop/switchyard was pushed

    Scenario: While the copy that the human had is still there
      Given the human cloned quietloop/switchyard a second time into "work/switchyard", and kept the first
      When T-Flow is started in the new copy
      Then T-Flow asks whether the human trusts the new copy, and names no repository that it may be
      And these repositories are on the board, in this order:
        | id           | name                 | folder          | how it stands |
        | switchyard   | quietloop/switchyard | switchyard      | ready         |
        | switchyard-2 | quietloop/switchyard | work/switchyard | not trusted   |

    Scenario: At the place of the deleted one, when its remote is another
      Given the human deleted their copy
      And the human cloned it again into "switchyard"
      And the remote of the new copy is "git@github.com:somebody/else.git", where it was "git@github.com:quietloop/switchyard.git"
      When T-Flow is started in the new copy
      Then T-Flow asks whether the human trusts the new copy, and names no repository that it may be
      And these repositories are on the board, in this order:
        | id           | name                 | folder     | how it stands |
        | switchyard   | quietloop/switchyard | switchyard | not there     |
        | switchyard-2 | somebody/else        | switchyard | not trusted   |

    Scenario: The human's answer cannot name a repository that T-Flow did not
      Given quietloop/ledger is on the board too
      And the human cloned quietloop/switchyard a second time into "work/switchyard", and kept the first
      And T-Flow was started in the new copy
      When the human says that the new copy is "ledger" of the board
      Then the request is refused with status 400 and the code "invalid_input"
      And the new copy is not trusted
      And these repositories are on the board, in this order:
        | id           | name                 | folder          | how it stands |
        | switchyard   | quietloop/switchyard | switchyard      | ready         |
        | ledger       | quietloop/ledger     | ledger          | ready         |
        | switchyard-2 | quietloop/switchyard | work/switchyard | not trusted   |

  Rule: A stranger's repository that names the same remote gets nothing by that

    Background:
      Given an agent at work on "Rate-limit the events API"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy

    Scenario: None of the work is of it, and nothing is made in it
      When T-Flow is started in a stranger's repository "theirs", whose remote is "git@github.com:quietloop/switchyard.git"
      Then the work is of the repository "switchyard"
      And the work does not say that it was taken up again
      And the stranger's repository has no worktrees

    Scenario: It does not keep the real one from being known
      Given T-Flow was started in a stranger's repository "theirs", whose remote is "git@github.com:quietloop/switchyard.git"
      And the human cloned it again into "switchyard"
      When T-Flow is started in the new copy
      Then T-Flow asks whether the new copy is "switchyard" of the board
      When the human says that the new copy is the one they had
      Then the work is of the repository "switchyard"
      And these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | ready         |
        | theirs     | quietloop/switchyard | theirs     | not trusted   |
