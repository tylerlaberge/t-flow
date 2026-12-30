Feature: That a disk or git would not say is not taken for an answer

  That nothing is in a place is one thing, and that the disk would not say what is there is another. Taken for the first,
  a passing error would have T-Flow put a repository on the board twice, or begin a board beside the one that there is.

  Rule: A passing error changes nothing

    Here the board is by itself, with no server around it. A folder is named from the one that they are all in.

    Scenario: A repository whose mark cannot be read now is not taken for another copy
      Given a repository in "switchyard" that the human trusts
      And "switchyard/.git/t-flow/mark" cannot be read for now
      When T-Flow is opened in "switchyard"
      Then T-Flow fails with an error that names "switchyard/.git/t-flow/mark"
      When T-Flow looks again how each repository stands
      Then the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |
      When "switchyard/.git/t-flow/mark" can be read again
      And T-Flow is opened in "switchyard"
      Then T-Flow has found "switchyard" of the board in "switchyard"
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | ready         |
      And since the server started, it was to do just this:
        | take up the work of switchyard |

    Scenario: A repository whose old board cannot be read now is not opened without it
      Given a repository in "switchyard" with the board of an earlier version, and its work "Bump Node" with a worktree
      And "switchyard/.git/t-flow" cannot be read for now
      When T-Flow is opened in "switchyard"
      Then T-Flow fails with an error that names "switchyard/.git/t-flow"
      And there is no repository on the board
      When "switchyard/.git/t-flow" can be read again
      And T-Flow is opened in "switchyard"
      Then this work is of "switchyard", and none is of "switchyard-2":
        | Bump Node |

  Rule: A folder is in no repository only when that is certain

    Scenario: What comes of asking for the repository of a folder
      Given an empty folder "plain"
      And a file "a-file"
      And an empty folder "closed"
      And "closed" cannot be read for now
      Then this comes of it when T-Flow asks which repository a folder is in:
        | folder  | what comes of it                  |
        | deleted | none                              |
        | plain   | none                              |
        | a-file  | none                              |
        | closed  | an error with "Permission denied" |

    Scenario Outline: git fails with "<words>"
      When git fails with "<words>", as T-Flow asks it which repository a folder is in
      Then <what> comes of it

      Examples:
        | words                                                                | what                              |
        | fatal: not a git repository (or any of the parent directories): .git | no repository                     |
        | fatal: this operation must be run in a work tree                     | no repository                     |
        | fatal: detected dubious ownership in repository                      | an error with "dubious"           |
        | fatal: Unable to create a thread                                     | an error with "thread"            |
        |                                                                      | an error with "git could not say" |

  Rule: The git folder of a repository is where git says that it is

    Scenario: It has a space in its name
      When git says that the git folder of a repository is "/my repo/.git"
      Then T-Flow takes it to be in "/my repo/.git"

    Scenario: git is too old to say it, and prints back what it was asked
      When git says "--path-format=absolute" and then ".git", where it is asked for the git folder of a repository
      Then T-Flow does not go on, and says "T-Flow needs git 2.31 or later."

  Rule: What only looks like a file is not waited for

    Here the board is by itself, with no server around it.

    Scenario: Pipes lie where T-Flow reads and writes files of its own
      Given a new repository in "switchyard"
      And a pipe in the place of "switchyard/.t-flow/.gitignore", which nobody writes to
      And a pipe in the place of "switchyard/.git/t-flow/mark", which nobody writes to
      When T-Flow is opened in "switchyard", and looks again how each repository stands
      Then that took less than 5 seconds
      And the board has these repositories, in this order:
        | id         | folder     | how it stands |
        | switchyard | switchyard | not trusted   |
      And "switchyard/.t-flow/.gitignore" is a file now, with the lines "state/" and "worktrees/"
