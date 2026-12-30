Feature: The human puts a repository on the board by its folder

  It is as if they had typed "t-flow start" there. Nothing runs in it before they say that they trust it.

  Here T-Flow runs in quietloop/switchyard. {beside} stands for the folder that this is in, and {home} for the
  home of the human.

  Rule: It is on the board at once

    Scenario: It is not trusted, and takes no work before the human says so
      Given the repository quietloop/ledger in "{beside}/ledger", which T-Flow does not know
      When the human adds the repository in "{beside}/ledger"
      Then T-Flow answers that this is quietloop/ledger, with the id "ledger", in "{beside}/ledger", and that it is "not trusted"
      And these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | ready         |
        | ledger     | quietloop/ledger     | ledger     | not trusted   |
      When the human adds the work "Write a greeting" in "ledger", and names no flow
      Then the request is refused with status 403 and the code "not_trusted"
      And the repository in "{beside}/ledger" has no worktrees

    Scenario Outline: It can be named <how>
      Given the repository quietloop/ledger in "<its folder>", which T-Flow does not know
      When the human adds the repository in "<typed>"
      Then T-Flow answers that this is quietloop/ledger, with the id "ledger", in "<its folder>", and that it is "not trusted"

      Examples:
        | how                         | its folder         | typed                        |
        | from the home of the human  | {home}/code/ledger | ~/code/ledger                |
        | by any folder that is in it | {beside}/ledger    | {beside}/ledger/src/delivery |

    Scenario: It is there once, however often it is added, and stays trusted
      Given the repository quietloop/ledger in "{beside}/ledger", which T-Flow does not know
      And the human added the repository in "{beside}/ledger", and trusts it
      When the human adds the repository in "{beside}/ledger"
      Then T-Flow answers that this is quietloop/ledger, with the id "ledger", in "{beside}/ledger", and that it is "ready"
      And these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | ready         |
        | ledger     | quietloop/ledger     | ledger     | ready         |

  Rule: What is no repository is refused, and the board stays as it was

    Scenario Outline: <what>
      Given T-Flow runs
      And a folder "{beside}/notes" that is in no repository
      When the human adds the repository in "<typed>"
      Then the request is refused with status <status> and the code "<code>"
      And the refusal says just this: "<why>"
      And "switchyard" is the only repository on the board

      Examples:
        | what                              | typed                  | status | code          | why                                                   |
        | A folder that is in no repository | {beside}/notes         | 409    | cannot_open   | {beside}/notes is not a git repository.               |
        | A folder that is not there        | {beside}/nowhere       | 409    | cannot_open   | There is no folder {beside}/nowhere.                  |
        | A file                            | {repository}/README.md | 409    | cannot_open   | {repository}/README.md is a file, and not a folder.   |
        | A folder named from no beginning  | code/ledger            | 400    | invalid_input | Give the whole path of the folder, from / or from ~/. |

    Scenario: A program that does not have the key adds none
      Given the repository quietloop/ledger in "{beside}/ledger", which T-Flow does not know
      When a caller without the key adds the repository in "{beside}/ledger"
      Then the request is refused with status 401 and the code "no_key"
      And "switchyard" is the only repository on the board
