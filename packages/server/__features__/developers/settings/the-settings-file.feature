Feature: The settings of the human are in one file, "~/.t-flow/settings.yaml"

  They say how many agents run at once, what an agent may do without asking, and where worktrees go. They hold
  for every repository. "t-flow settings" prints those that are in force.

  Rule: What the file does not say is as T-Flow has it by itself

    Scenario: With no file all of it is
      Given there is no settings file
      When the human types "t-flow settings"
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | agents.runtime: claude                 |
        | agents.limit: 4                        |
        | agents.model: Claude Code's default    |
        | agents.permissions: auto               |
        | agents.heavy: none                     |
        | worktrees.directory: .t-flow/worktrees |

    Scenario: What the file says holds, and the rest stays
      Given the settings file says:
        """
        agents:
          limit: 1
          permissions: ask
        """
      When the human types "t-flow settings"
      Then the command ends with the exit code 0
      And the command prints these lines, and no other:
        | agents.runtime: claude                 |
        | agents.limit: 1                        |
        | agents.model: Claude Code's default    |
        | agents.permissions: ask                |
        | agents.heavy: none                     |
        | worktrees.directory: .t-flow/worktrees |

    Scenario: What T-Flow would do by itself can be said by name
      Given the settings file says:
        """
        agents:
          permissions: auto
        """
      When the human types "t-flow settings"
      Then the command ends with the exit code 0
      And the command prints the line "agents.permissions: auto"

  Rule: They are in force when T-Flow starts

    Scenario: As many agents may run at once as they say
      Given there is room for 7 agents at once
      When the human starts T-Flow
      Then T-Flow says that up to 7 agents may run at once
      And T-Flow says of its checks, among others:
        | check | is well | what it says           |
        | limit | yes     | up to 7 agents at once |

    Scenario: Agents are left to Claude Code's auto mode where the settings do not say
      Given the settings file says:
        """
        agents:
          runtime: puppet
        """
      When the human starts T-Flow
      Then T-Flow says that agents have the permissions "auto"

  Rule: They are the same everywhere

    Scenario Outline: They are printed <where>
      Given the settings file says:
        """
        agents:
          limit: 9
        """
      When the human types "t-flow settings" <where>
      Then the command ends with the exit code 0
      And the command prints the line "agents.limit: 9"

      Examples:
        | where                                |
        | in quietloop/switchyard              |
        | in quietloop/ledger                  |
        | in a folder that is in no repository |

    Scenario: They are in force in whichever repository T-Flow is started
      Given the settings file says:
        """
        agents:
          runtime: puppet
          limit: 9
        """
      When T-Flow is started in quietloop/ledger
      Then T-Flow says there that up to 9 agents may run at once

    Scenario: They are read through a link, as somebody has it who keeps such files together
      Given the settings file is a link to another file, which says:
        """
        agents:
          permissions: ask
        """
      When the human types "t-flow settings"
      Then the command ends with the exit code 0
      And the command prints the line "agents.permissions: ask"

  Rule: What is wrong with the file is named, and nothing starts

    Scenario Outline: <what> is no <setting>
      Given the settings file says:
        """
        agents:
          <setting>: <what>
        """
      When the human types "<command>"
      Then the command ends with the exit code 1
      And the command complains, and prints nothing else:
        """
        ~/.t-flow/settings.yaml is not valid:
          agents.<setting>: <why>
        """

      Examples:
        | what       | setting     | command                | why                                         |
        | none       | limit       | t-flow settings        | must be a whole number of agents, 1 or more |
        | none       | limit       | t-flow start --no-open | must be a whole number of agents, 1 or more |
        | everything | permissions | t-flow settings        | must be auto, accept-edits, ask or bypass   |

  Rule: A file that cannot be read is not taken for none

    One that says "ask" would leave agents to do what they like if it were, without a word.

    Scenario Outline: Nothing starts with <what>
      Given the settings file <does not let itself be read>
      When the human types "t-flow start --no-open"
      Then the command ends with the exit code 1
      And the command complains with "~/.t-flow/settings.yaml cannot be read: <why>"

      Examples:
        | what                      | does not let itself be read        | why                             |
        | one that nobody may read  | says "ask", and nobody may read it | EACCES: permission denied       |
        | a link that leads nowhere | is a link that leads nowhere       | it is a link that leads nowhere |
        | a folder                  | is a folder                        | EISDIR: illegal operation       |
