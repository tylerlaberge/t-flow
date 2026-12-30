Feature: There is one T-Flow for the human, wherever they type its command

  In what the command prints, {address} stands for where T-Flow listens and {key} for its key.

  Rule: A second start points at the T-Flow that runs, and starts no other

    Scenario: In the same repository
      Given T-Flow runs
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 0, and has started no other T-Flow
      And the command prints these lines, and no other:
        | T-Flow is already running at {address}        |
        | Open it at {address}/?key={key}&in=switchyard |

    Scenario: A T-Flow that was killed does not stand in the way of the next
      Given T-Flow runs
      When T-Flow is killed, and starts again
      And the human types "t-flow status"
      Then the command ends with the exit code 0
      And the command prints the line "T-Flow is running at {address}"

  Rule: "t-flow status" says how T-Flow stands

    Scenario: It says where T-Flow runs, and which address opens the app
      Given T-Flow runs
      When the human types "t-flow status"
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | T-Flow is running at {address}                |
        | Open it at {address}/?key={key}&in=switchyard |

    Scenario Outline: It finds T-Flow from <where>
      Given T-Flow runs
      When the human types "t-flow status" in <where>
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | T-Flow is running at {address}  |
        | Open it at {address}/?key={key} |

      Examples:
        | where                             |
        | quietloop/ledger                  |
        | a folder that is in no repository |

    Scenario: It puts no repository on the board: only a start does
      Given T-Flow runs
      When the human types "t-flow status" in quietloop/ledger
      Then "switchyard" is the only repository on the board

    Scenario: It says what T-Flow found wrong at the start, and how to put it right
      Given T-Flow runs
      And the human typed "t-flow start --no-open" in the repository "empty", which has no commit yet
      When the human types "t-flow status" in the repository "empty"
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | T-Flow is running at {address}                                                       |
        | Open it at {address}/?key={key}&in=empty                                             |
        | A check failed when it started: git worktrees need a first commit in this repository |

    Scenario: It says so when T-Flow does not run
      When the human types "t-flow status"
      Then the command ends with the exit code 1
      And the command prints these lines, and no other:
        | T-Flow is not running here. |

  Rule: "t-flow stop" ends it

    Scenario Outline: From <where>
      Given T-Flow runs
      When the human types "t-flow stop" in <where>
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | Stopped T-Flow at {address} |
      And the server has ended
      And T-Flow does not run

      Examples:
        | where                             |
        | quietloop/switchyard              |
        | quietloop/ledger                  |
        | a folder that is in no repository |

    Scenario: It says so when there is nothing to stop
      When the human types "t-flow stop"
      Then the command ends with the exit code 1
      And the command prints these lines, and no other:
        | T-Flow is not running here. |
