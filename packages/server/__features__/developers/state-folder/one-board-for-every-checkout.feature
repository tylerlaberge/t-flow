Feature: The worktrees of a repository have one T-Flow and one board, and a copy of it is another repository

  In what the command prints, {address} stands for where T-Flow listens and {key} for its key.

  Rule: A command that is typed in another worktree finds the T-Flow that runs

    Background:
      Given T-Flow runs

    Scenario Outline: "<command>" does
      When the human types "<command>" in another worktree of the repository
      Then the command ends with the exit code 0, and has started no other T-Flow
      And the command prints these lines, and no other:
        | <first line>                                  |
        | Open it at {address}/?key={key}&in=switchyard |

      Examples:
        | command                | first line                             |
        | t-flow status          | T-Flow is running at {address}         |
        | t-flow start --no-open | T-Flow is already running at {address} |

    Scenario: "t-flow stop" stops it
      When the human types "t-flow stop" in another worktree of the repository
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | Stopped T-Flow at {address} |
      And the server has ended

  Rule: The board is the same, whichever worktree T-Flow is started in

    Scenario: Work that was added in one is there when T-Flow is started in the other
      Given work "CSV export for the delivery log" that waits at the gate "Approve the plan"
      When T-Flow is stopped, and started in another worktree of the repository
      Then this is all the work on the board there:
        | work                            | state   |
        | CSV export for the delivery log | waiting |

  Rule: A copy of the whole folder, git's own folder included, is another repository

    Scenario: It has none of the work, and gets work of its own
      Given work described as "Rate-limit the events API"
      And the human copied the folder of the repository while T-Flow ran, opened T-Flow in the copy and trusts that too
      When the human adds the work "Bump Node to 22" in "copy", and names no flow
      Then the board has these repositories, and this work of each:
        | repository | its folder | its work                  |
        | switchyard | switchyard | Rate-limit the events API |
        | copy       | copy       | Bump Node to 22           |
