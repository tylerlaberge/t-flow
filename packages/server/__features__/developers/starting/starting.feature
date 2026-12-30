Feature: The human starts T-Flow with one command, "t-flow start"

  It serves the app and what the app asks of it at one address. It keeps the board, the flows and the settings
  of the human in their home folder, so it works from whichever folder the command is typed in.

  In the lines that T-Flow prints, {address} stands for where it listens and {key} for its key.

  Scenario: It says where it listens, and which address opens the app, and serves the app there
    When the human starts T-Flow
    Then the last lines that T-Flow printed are:
      | T-Flow is listening at {address}              |
      | Open it at {address}/?key={key}&in=switchyard |
    And T-Flow serves the page of the app

  Scenario: It answers that it is well, with its version
    When the human starts T-Flow
    Then T-Flow says that it is well, and of version "1000"

  Scenario: It serves the app at an address that only the app knows
    When a caller with the key asks for the address "/work/anything"
    Then T-Flow answers with the page of the app, just as it does to who has the key

  Scenario: It refuses what the app cannot ask
    When a caller with the key asks for the address "/api/nothing-here"
    Then T-Flow answers with the status 404 and the code "not_found", as JSON

  Scenario: It starts in a folder that is in no repository too
    When T-Flow is started in a folder that is in no repository
    Then T-Flow printed there these lines, and no other:
      | T-Flow is listening at {address} |
      | Open it at {address}/?key={key}  |
    And T-Flow serves the page of the app there
    And there is no work on the board there

  Rule: At the first start there are no flows, and T-Flow brings none

    Scenario: It says so, and where the human adds one, and writes no file for them
      Given there are no flows yet
      When the human starts T-Flow
      Then T-Flow printed these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | No flows yet: add one on the Flows page of the app.                               |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |
      And there are no flows, and nothing is wrong with that
      And the home folder has no "flows.yaml"

  Rule: A later start leaves the files of the human as they are

    Scenario: It says nothing of flows when there are some, and does not write their file
      Given the human has flows in their flows file
      When the human starts T-Flow
      And T-Flow restarts
      Then the flows file is as it was
      And T-Flow printed these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |

    Scenario: All that git sees of T-Flow in the repository is the file by which it ignores the rest
      Given an agent at work on "CSV export for the delivery log"
      Then git finds these new files in the repository, and nothing else new:
        | .t-flow/.gitignore |
