Feature: One T-Flow has the work of every repository, wherever it is started

  One server runs on a machine, whichever directory it was started in. All the others open the same board, with
  all of the human's agents.

  Here T-Flow runs in quietloop/switchyard. In what is printed, {address} stands for where it listens and {key}
  for its key.

  Rule: To start T-Flow in another repository puts that on the board, and starts no other server

    Scenario: The address that is printed opens the same board there
      Given T-Flow runs
      When the human types "t-flow start --no-open" in quietloop/ledger
      Then the command ends with the exit code 0, and has started no other T-Flow
      And the command prints these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | T-Flow is already running at {address}                                            |
        | Open it at {address}/?key={key}&in=ledger                                         |
      And these repositories are on the board, in this order:
        | id         | name                 | folder     | how it stands |
        | switchyard | quietloop/switchyard | switchyard | ready         |
        | ledger     | quietloop/ledger     | ledger     | not trusted   |

    Scenario: The browser opens there by a pass, as at a first start, and is not told the key
      Given T-Flow runs
      When the human types "t-flow start" in quietloop/ledger
      Then the browser was told to open just "{address}/?pass={pass}&in=ledger", with a pass of 32 bytes
      And what the browser was told does not hold the key

    Scenario: The app that is open is told of it
      Given the app listens to what changes
      When the human types "t-flow start --no-open" in quietloop/ledger
      Then the app is told of these repositories, in this order:
        | id         | how it stands |
        | switchyard | ready         |
        | ledger     | not trusted   |

    Scenario: A repository that T-Flow refuses to open changes nothing on the board
      Given an agent at work on "Rate-limit the events API"
      And quietloop/ledger has a link in the place of ".t-flow/worktrees"
      When the human types "t-flow start --no-open" in quietloop/ledger
      Then the command ends with the exit code 1, and has started no other T-Flow
      And the first line that the command complains with is "T-Flow did not start: .t-flow/worktrees is a symbolic link."
      And "switchyard" is the only repository on the board
      And its agent is working
      And T-Flow still runs

    Scenario: Of two starts at the same moment, in two repositories, one starts T-Flow and the other points at it
      When the human starts T-Flow in quietloop/switchyard and in quietloop/ledger at the same moment
      Then one of them runs, and the other has ended and says that T-Flow is already running at the address of the first

  Rule: The board has the work of all

    Background:
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger

    Scenario: Each piece of work says which repository it is in
      Then the board has the work of these repositories, in this order:
        | work                                    | repository |
        | Rate-limit the events API               | switchyard |
        | Round half to even in the trial balance | ledger     |
      And whoever asks from quietloop/ledger is shown the same board

    Scenario: T-Flow counts the agents and the gates of all, from whichever repository it is asked
      Given the agent of "Rate-limit the events API" handed over "Plan written"
      Then T-Flow says this of itself, asked from each of these repositories:
        | asked from | repository           | folder     | agents that run | in the queue | work that needs the human |
        | switchyard | quietloop/switchyard | switchyard | 1 of 4          | 0            | 1                         |
        | ledger     | quietloop/ledger     | ledger     | 1 of 4          | 0            | 1                         |

    Scenario: The next start takes up the work of all, in whichever repository it is typed
      Given the agent of "Round half to even in the trial balance" handed over "Plan written"
      When T-Flow is stopped, and started next in quietloop/ledger
      Then all work stands like this:
        | work                                    | state   |
        | Rate-limit the events API               | working |
        | Round half to even in the trial balance | waiting |
      And "Rate-limit the events API" is the only work that says it was taken up again
      And T-Flow says that it resumed 1 agent, that 0 wait for the human, and that 1 gate is open
      And the board has the work of these repositories, in this order:
        | work                                    | repository |
        | Rate-limit the events API               | switchyard |
        | Round half to even in the trial balance | ledger     |
