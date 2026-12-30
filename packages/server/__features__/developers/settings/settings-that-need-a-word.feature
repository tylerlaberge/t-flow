Feature: Settings that would hand over the machine need the word of whoever starts T-Flow

  Two settings hand the machine to whoever wrote them: agents that run with no permission checks, which is
  "bypass", and the puppets of T-Flow's own tests, which run any command that they are sent. The settings are
  the human's, but an agent that runs as the human can write there. So the file may ask for either, and cannot
  put it in force. Whoever starts T-Flow can, for one start at a time.

  In the lines that T-Flow prints, {address} stands for where it listens and {key} for its key.

  Rule: Bypass needs "--allow-bypass"

    Scenario: A start that does not say so is refused, with what bypass is and what to type to mean it
      Given the settings give agents the permissions "bypass"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the command complains, and prints nothing else:
        """
        T-Flow did not start: ~/.t-flow/settings.yaml sets agents.permissions to bypass.

        Under bypass, agents run with no permission checks: they run any command and change any file
        on this machine without asking you, in every repository you start T-Flow in. Your agents can
        write to that file as you can, so an agent may have written it, and not you.

        If you mean it, run:
          t-flow start --allow-bypass
        If you do not, set agents.permissions to auto in the file, or take that line out.
        """

    Scenario: Such a start writes nothing
      Given there are no flows yet
      And the settings give agents the permissions "bypass"
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And T-Flow does not run
      And git finds nothing new in the repository
      And the repository has no ".git/t-flow"
      And there is nothing but "settings.yaml" in the home folder

    Scenario: With it T-Flow starts, and says once more what that means
      Given the settings give agents the permissions "bypass"
      And the human types "--allow-bypass" at each start of T-Flow
      When the human starts T-Flow
      Then T-Flow printed these lines, and no other:
        | Agents run with no permission checks: they do anything on this machine without asking you. |
        | This repository is not trusted yet: the app asks you before any agent runs in it.          |
        | T-Flow is listening at {address}                                                           |
        | Open it at {address}/?key={key}&in=switchyard                                              |
      And T-Flow says that agents have the permissions "bypass"

    Scenario: It holds for one start
      Given the settings give agents the permissions "bypass"
      And the human started T-Flow with "--allow-bypass", and stopped it
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the command complains, among other lines, "  t-flow start --allow-bypass"

    Scenario: Nothing in the environment stands for it, though puppets are let in there
      Given the settings give agents the permissions "bypass"
      When the human types "t-flow start --no-open" where T_FLOW_PUPPET is "1"
      Then the command ends with the exit code 1
      And the command complains, among other lines, "T-Flow did not start: ~/.t-flow/settings.yaml sets agents.permissions to bypass."

    Scenario Outline: Where the settings say "<permissions>" it changes nothing, and T-Flow says nothing of it
      Given the settings give agents the permissions "<permissions>"
      And the human types "--allow-bypass" at each start of T-Flow
      When the human starts T-Flow
      Then T-Flow printed these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |
      And T-Flow says that agents have the permissions "<permissions>"

      Examples:
        | permissions  |
        | auto         |
        | accept-edits |
        | ask          |

    Scenario Outline: "<permissions>" needs no word at all
      Given the settings give agents the permissions "<permissions>"
      When the human starts T-Flow
      Then T-Flow printed these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |
      And T-Flow says that agents have the permissions "<permissions>"

      Examples:
        | permissions  |
        | auto         |
        | accept-edits |
        | ask          |

    Scenario: "t-flow settings" says that bypass needs it
      Given the settings give agents the permissions "bypass"
      When the human types "t-flow settings"
      Then the command ends with the exit code 0
      And the command prints the line "agents.permissions: bypass, in force only when started with --allow-bypass"

  Rule: Puppets are for T-Flow's own tests alone

    Those say so in the environment, by T_FLOW_PUPPET=1.

    Scenario: Outside of them a start is refused
      Given the settings name puppets for agents, and the environment does not let them in
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the command complains, and prints nothing else:
        """
        T-Flow did not start: ~/.t-flow/settings.yaml sets agents.runtime to puppet.

        The puppet agents are for T-Flow's own tests, and do no work.
        Take that line out of the file, and T-Flow runs Claude.
        """

    Scenario: The word that allows bypass does not let them in
      Given the settings name puppets for agents, and the environment does not let them in
      When the human types "t-flow start --no-open --allow-bypass"
      Then the command ends with the exit code 1
      And the command complains, among other lines, "T-Flow did not start: ~/.t-flow/settings.yaml sets agents.runtime to puppet."

    Scenario Outline: No other word in the environment lets them in: "<word>"
      Given the settings name puppets for agents, and the environment does not let them in
      When the human types "t-flow start --no-open" where T_FLOW_PUPPET is "<word>"
      Then the command ends with the exit code 1
      And the command complains, among other lines, "T-Flow did not start: ~/.t-flow/settings.yaml sets agents.runtime to puppet."

      Examples:
        | word |
        |      |
        | 0    |
        | true |
        | no   |

    Scenario: "1" does
      Given the settings name puppets for agents, and the environment does not let them in
      When the human types "t-flow start --no-open" where T_FLOW_PUPPET is "1"
      Then the command starts T-Flow, and complains of nothing

    Scenario Outline: Where Claude runs as agents there are none, though the environment lets them in: <what>
      Given the settings have Claude Code run as agents, which is signed in to nothing here
      When a caller with the key <does it>, as if there were puppets
      Then the request is refused with status 404 and the code "not_found"

      Examples:
        | what               | does it                                  |
        | what an agent does | has an agent run a command               |
        | what the plan is   | says how much of the Claude plan is used |

  Rule: Settings that would come along from a repository need the same word as any

    An earlier version of T-Flow read the settings in the checkout of each repository. The first start in one
    that the human trusted then takes them along to the home folder, and they hold from that start on.

    Scenario Outline: With <what> nothing starts, and nothing comes along
      Given an earlier version of T-Flow was trusted here, and read "<setting>" for its agents in ".t-flow/settings.yaml"
      And the environment does not let puppets in
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the first line that the command complains with is "<why>"
      And there is no home folder

      Examples:
        | what              | setting             | why                                                                            |
        | bypass            | permissions: bypass | T-Flow did not start: .t-flow/settings.yaml sets agents.permissions to bypass. |
        | puppets           | runtime: puppet     | T-Flow did not start: .t-flow/settings.yaml sets agents.runtime to puppet.     |
        | what is not valid | limit: none         | .t-flow/settings.yaml is not valid:                                            |
