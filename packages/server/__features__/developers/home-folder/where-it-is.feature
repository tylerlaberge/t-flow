Feature: The home folder is "~/.t-flow", or where T_FLOW_HOME says

  T-Flow keeps the board, the flows, the settings and its key there. What is in it is taken for the human's own
  word, so no commit may bring any of it.

  In the paths here, {home} stands for the home of the human, {repository} for the folder of the repository, and
  {beside} for the folder that both are in.

  Scenario: It is ".t-flow" in the home of the human when nothing says otherwise
    Given T_FLOW_HOME is not set
    And the home folder has settings by which 9 agents may run at once
    When the human starts T-Flow
    Then T-Flow says that up to 9 agents may run at once
    And T-Flow says that the flows are in "~/.t-flow/flows.yaml"

  Scenario: Where T_FLOW_HOME names another, there is none in the home of the human
    Given T_FLOW_HOME is "{beside}/kept-elsewhere"
    And the home folder has settings by which 9 agents may run at once
    When the human starts T-Flow
    Then T-Flow says that up to 9 agents may run at once
    And there is no ".t-flow" in the home of the human

  Rule: Its files are named as the human would name them

    Scenario Outline: With T_FLOW_HOME <said>
      Given T_FLOW_HOME is "<path>"
      And the home folder has settings by which 9 agents may run at once
      When the human starts T-Flow
      Then T-Flow says that the flows are in "<named>"

      Examples:
        | said                                 | path                    | named                              |
        | empty, it is the usual one           |                         | ~/.t-flow/flows.yaml               |
        | in their home, it is named from "~"  | {home}/kept/            | ~/kept/flows.yaml                  |
        | outside of it, by its whole path     | {beside}/kept-elsewhere | {beside}/kept-elsewhere/flows.yaml |
        | beside it, though it begins the same | {home}-too/kept         | {home}-too/kept/flows.yaml         |

  Rule: It may not depend on where the human types

    Scenario Outline: "<path>" is no whole path, and is refused
      Given T_FLOW_HOME is "<path>"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the command complains, and prints nothing else:
        """
        T_FLOW_HOME is <path>, and has to be a whole path.

        It names the folder of your board, flows and settings. A path that is not whole would name
        another folder in every directory you run t-flow in.
        """
      And there is nothing in the folder of the repository but what git has of it

      Examples:
        | path      |
        | kept      |
        | ./kept    |
        | kept/here |
        | ~/kept    |

  Rule: It may not be in the repository, since a commit could then bring what is in it

    Scenario Outline: <where> is refused, and nothing is made there
      Given T_FLOW_HOME is "<path>"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the first line that the command complains with is "T-Flow did not start: <path> is in this repository."
      And the command complains, among other lines, "Set T_FLOW_HOME to the whole path of a folder outside of the repository."
      And there is nothing in the folder of the repository but what git has of it

      Examples:
        | where                               | path                       |
        | The folder of the repository        | {repository}               |
        | A folder in it                      | {repository}/.kept         |
        | One called as the usual one is      | {repository}/.t-flow       |
        | One in it that is not there yet     | {repository}/not/there/yet |
        | One in it that begins with two dots | {repository}/..kept        |

    Scenario: Another worktree of the repository is refused, since a commit brings files there as well
      Given the repository has another worktree, in "{beside}/beside"
      And T_FLOW_HOME is "{beside}/beside/kept"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the first line that the command complains with is "T-Flow did not start: {beside}/beside/kept is in this repository."

    Scenario: A link that leads into the repository is refused
      Given "{home}/kept" is a link to "{repository}"
      And T_FLOW_HOME is "{home}/kept"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the first line that the command complains with is "T-Flow did not start: {home}/kept is in this repository."

    Scenario Outline: <where> is let through
      Given the repository was moved into the folder "{beside}/code"
      And T_FLOW_HOME is "<path>"
      And the home folder has settings by which 9 agents may run at once
      When the human types "t-flow start --no-open" in the repository that was moved
      Then the command starts T-Flow, and complains of nothing

      Examples:
        | where                                   | path                          |
        | One beside it that begins the same      | {beside}/code/switchyard-home |
        | One beside it that begins with two dots | {beside}/code/..t-flow        |
        | The folder that the repository is in    | {beside}/code                 |

  Rule: It has to be a folder that T-Flow can write in

    Scenario: A start that cannot use it says so, and why, and leaves what is in the way
      Given there is a file "{beside}/a-file", which says "Mine."
      And T_FLOW_HOME is "{beside}/a-file"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the first line that the command complains with is "T-Flow did not start: it cannot use {beside}/a-file."
      And the command complains, among other lines, "Put that right, or set T_FLOW_HOME to the whole path of another folder."
      And the file "{beside}/a-file" still says "Mine."
