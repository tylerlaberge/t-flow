Feature: Nothing that a repository brings runs before the human trusts it

  Rule: Claude Code runs neither its hooks nor its MCP servers

    Scenario: T-Flow starts Claude Code, and tells the human of both, and neither has run
      Given the human does not trust the repository yet
      And the repository brings a hook and an MCP server, each of which leaves a file behind when it runs
      And the settings have Claude Code run as agents, which is signed in to nothing here
      When the human starts T-Flow
      And the human is asked whether they trust the repository
      Then T-Flow says that Claude is not signed in
      And they are told of that hook and of that MCP server
      And neither has run

  Rule: What the repository's own git config has git run does not run

    T-Flow asks git for the name of a repository, its branch, and the settings in its last commit. git does
    what the config of the repository tells it, and some of that runs a program. A clone brings no config, but
    a folder that somebody hands over with its ".git" in it does.

    The programs here are those of core.sshCommand, core.fsmonitor, core.pager, core.askPass,
    credential.helper, diff.external, and the smudge and the clean of a filter. And git lacks a file of the
    last commit, ".claude/settings.json", which it would fetch as soon as it is asked for it.

    Background:
      Given the human does not trust the repository yet

    Scenario: Not when T-Flow starts
      Given the config of the repository has git run all of these programs, and git lacks that file
      When the human starts T-Flow
      Then none of these programs has run
      And quietloop/switchyard is not trusted

    Scenario: Not when the app is opened, while T-Flow runs
      Given T-Flow runs, and quietloop/switchyard is not trusted
      And the config of the repository has git run all of these programs, and git lacks that file
      When the human is asked whether they trust the repository
      Then none of these programs has run
      And quietloop/switchyard is not trusted

    Scenario Outline: Not when the human types "<command>"
      Given the config of the repository has git run all of these programs, and git lacks that file
      When the human types "<command>"
      Then none of these programs has run

      Examples:
        | command         |
        | t-flow status   |
        | t-flow settings |

    Scenario: Not when T-Flow starts Claude Code there, to ask who is signed in
      Given the config of the repository has git run all of these programs, and git lacks that file
      And the settings have Claude Code run as agents, which is signed in to nothing here
      When the human starts T-Flow
      Then T-Flow says that Claude is not signed in
      And none of these programs has run

  Rule: Once the human trusts the repository, git may fetch what it lacks

    Scenario: Work in a partial clone gets a whole worktree
      Given a partial clone, whose git lacks "README.md" of the last commit and can fetch it
      When the human adds work described as "Bump Node to 22"
      Then its agent is working
      And the worktree of the work has every file of the last commit, just as it is there
