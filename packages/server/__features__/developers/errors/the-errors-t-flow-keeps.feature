Feature: T-Flow keeps every error that it writes to its terminal, for the app to show

  Much of what goes wrong is the answer to nobody's request, and the terminal may not be in view.

  {beside} stands for the folder that the repository is in.

  Rule: Each error says what T-Flow could not do, why, when, and about which work

    Scenario: There are none while nothing has gone wrong
      When the human adds work described as "Bump Node to 22"
      Then T-Flow keeps no errors

    Scenario: A request that failed
      Given there is a branch "tf" already
      When T-Flow fails to add the work "Bump Node to 22"
      Then T-Flow keeps these errors, the newest first:
        | what it could not do               | why it says so         | about the work |
        | T-Flow failed to answer a request. | 'refs/heads/tf' exists |                |
      And that error has a time between the start of T-Flow and now
      And that error has details, with its cause and the places in the code of T-Flow that it went through

    Scenario: A request about a piece of work that failed
      Given work "Bump Node to 22" that failed, and a file in the place of the folder for worktrees
      When the human retries the work
      Then the request is refused with status 500 and the code "internal_error"
      And T-Flow keeps these errors, the newest first:
        | what it could not do               | why it says so              | about the work  |
        | T-Flow failed to answer a request. | EEXIST: file already exists | Bump Node to 22 |

    Scenario: An error about work that the answer said nothing of
      Given work "Bump Node to 22" that failed, whose worktree is gone and cannot be made anew by git
      When the human retries it in vain
      Then T-Flow keeps these errors, the newest first:
        | what it could not do                                      | why it says so   | about the work  |
        | The worktree of "Bump Node to 22" could not be made anew. | git worktree add | Bump Node to 22 |

    Scenario: An error after an answer that all went well
      When the human discards the work "CSV export", and T-Flow fails to delete its files
      Then T-Flow keeps these errors, the newest first:
        | what it could not do                                    | why it says so            | about the work |
        | T-Flow could not follow a move through (discard-files). | EACCES: permission denied | CSV export     |

    Scenario: A repository that could not be opened
      Given the repository quietloop/ledger in "{beside}/ledger", which T-Flow does not know
      And T-Flow may not write in the folder "{beside}/ledger"
      When the human adds the repository in "{beside}/ledger"
      Then the request is refused with status 409 and the code "cannot_open"
      And T-Flow keeps these errors, the newest first:
        | what it could not do                | why it says so            | about the work |
        | T-Flow could not open a repository. | EACCES: permission denied |                |

  Rule: They are all there for as long as T-Flow runs

    Scenario: The newest comes first
      Given the human discarded the work "CSV export", and T-Flow failed to delete its files
      And there is a branch "tf" already
      When T-Flow fails to add the work "Bump Node to 22"
      Then T-Flow keeps these errors, the newest first:
        | what it could not do                                    | why it says so            | about the work |
        | T-Flow failed to answer a request.                      | 'refs/heads/tf' exists    |                |
        | T-Flow could not follow a move through (discard-files). | EACCES: permission denied | CSV export     |

    Scenario: The same error twice is kept twice
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      When T-Flow fails to add the work "Bump Node to 22"
      Then T-Flow keeps these errors, the newest first:
        | what it could not do               | why it says so         | about the work |
        | T-Flow failed to answer a request. | 'refs/heads/tf' exists |                |
        | T-Flow failed to answer a request. | 'refs/heads/tf' exists |                |
      And each of them has an id of its own

    Scenario: The app is told of an error as it happens
      Given there is a branch "tf" already
      And the app listens to what changes
      When T-Flow fails to add the work "Bump Node to 22"
      Then the app is told of 1 error, just as T-Flow keeps it

    Scenario: A T-Flow that was started again begins with none
      Given there is a branch "tf" already
      And T-Flow failed to add the work "Bump Node to 22"
      And T-Flow keeps 1 error
      When T-Flow restarts
      Then T-Flow keeps no errors
