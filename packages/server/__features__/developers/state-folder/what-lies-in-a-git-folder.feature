Feature: T-Flow believes nothing that it finds in a git folder but its own mark

  T-Flow has a folder of its own in the git folder of a repository, ".git/t-flow". All that it keeps there is the
  mark by which it knows the copy that the human trusts. No commit can bring that folder. But whoever packs up a
  repository with its ".git", and gives it to somebody, can put anything there, just as a commit can bring
  anything in a folder ".t-flow/state". So what lies there may say whatever a stranger likes: that the human
  trusts the repository, which work there is, and where T-Flow runs.

  In what T-Flow prints, {address} stands for where it listens, such as http://localhost:4317, and {key} for its
  key.

  Rule: A board that lies there is not the human's

    A stranger left a board there, with a piece of work and a file of that. It says that the human trusts the
    repository at this very place. A key and the note of a server lie beside it.

    Background:
      Given the human does not trust the repository yet

    Scenario Outline: T-Flow takes nothing from "<folder>", says nothing of it, and leaves it as it is
      Given a stranger left a board in "<folder>" of the repository, with work, a file, a key and a note
      When the human starts T-Flow
      Then quietloop/switchyard is not trusted
      And there is no work on the board
      And T-Flow printed these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |
      And all that the stranger left is as it was, and nothing else lies there

      Examples:
        | folder        |
        | .git/t-flow   |
        | .t-flow/state |

    Scenario: Once the human trusts the repository, T-Flow leaves its mark there, and changes nothing else
      Given a stranger left a board in ".git/t-flow" of the repository, with work, a file, a key and a note
      And T-Flow runs, and quietloop/switchyard is not trusted
      When the human trusts the repository
      Then quietloop/switchyard is trusted, with nothing told of what it brings
      And there is no work on the board
      And all that the stranger left is as it was, and the mark of T-Flow lies there too

  Rule: A note of a server that lies there leads T-Flow to nobody

    Another program listens on this machine, and would answer as T-Flow does. The note says that it is the T-Flow
    of this repository, though it is none of the human's.

    Background:
      Given another program is noted in ".git/t-flow" as the T-Flow that runs for this repository

    Scenario Outline: "<command>" does not take that program for T-Flow
      When the human types "<command>"
      Then the command ends with the exit code 1
      And the command prints these lines, and no other:
        | T-Flow is not running here. |
      And that program was asked nothing, and still runs

      Examples:
        | command       |
        | t-flow status |
        | t-flow stop   |

    Scenario: T-Flow starts beside it
      When the human types "t-flow start --no-open"
      Then the command starts T-Flow, and complains of nothing
      And that program was asked nothing, and still runs
