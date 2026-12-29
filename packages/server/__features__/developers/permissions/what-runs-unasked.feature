Feature: What an agent does without asking the human

  The setting "permissions" says how much that is. Claude Code decides some calls of a tool by itself, and
  asks T-Flow about the others: T-Flow lets such a call run, or asks the human.

  The worktree of the agent is /worktrees/tf-rate-limit.

  Rule: Claude Code is started in the mode that the setting calls for

    Scenario Outline: Under "<setting>" it <what>
      When Claude Code is started under the setting "permissions: <setting>"
      Then it runs in its mode "<mode>"

      Examples:
        | setting      | what                                            | mode              |
        | auto         | checks each call, and lets through what is safe | auto              |
        | accept-edits | asks about every call that changes something    | default           |
        | ask          | asks about every call that changes something    | default           |
        | bypass       | asks about nothing                              | bypassPermissions |

    Scenario: Under "auto", a call that it cannot check is put to T-Flow, and not just refused
      When Claude Code is started under the setting "permissions: auto"
      Then it asks T-Flow about a call that it cannot check

  Rule: Under "accept-edits" an agent changes the files of its work unasked, and nothing else

    Background:
      Given a Claude agent at work, under the setting "permissions: accept-edits"

    Scenario: An edit to a file of its worktree
      When it wants to edit the file "/worktrees/tf-rate-limit/src/limiter.ts"
      Then the call runs, and the human is not asked

    Scenario Outline: The human is asked about a change to <what>
      When it wants to write the file "<path>"
      Then the human is asked to allow "<call>"

      Examples:
        | what                   | path                                 | call              |
        | a file outside of it   | /etc/hosts                           | Write /etc/hosts  |
        | one of git's own files | /worktrees/tf-rate-limit/.git/config | Write .git/config |

    Scenario: The human is asked about a command, and reads what would run and what for
      When it wants to run the command "gh pr create --draft", to "Open a draft pull request"
      Then the human is asked to allow "Bash gh pr create --draft"
      And they read that it is to "Open a draft pull request"
      And they can answer "Allow once" or "Deny"

  Rule: Under "auto" and "ask", whatever Claude Code asks about is put to the human

    Scenario Outline: Under "<setting>", an edit to a file of its worktree
      Given a Claude agent at work, under the setting "permissions: <setting>"
      When it wants to edit the file "/worktrees/tf-rate-limit/src/limiter.ts"
      Then the human is asked to allow "Edit src/limiter.ts"

      Examples:
        | setting |
        | auto    |
        | ask     |

    Scenario Outline: Under "<setting>", a command
      Given a Claude agent at work, under the setting "permissions: <setting>"
      When it wants to run the command "gh pr create --draft", to "Open a draft pull request"
      Then the human is asked to allow "Bash gh pr create --draft"
      And they can answer "Allow once" or "Deny"

      Examples:
        | setting |
        | auto    |
        | ask     |

  Rule: Some things are the same under every setting

    Scenario Outline: Under "<setting>", T-Flow's own tools run unasked, such as the one to hand over with
      Given a Claude agent at work, under the setting "permissions: <setting>"
      When it calls T-Flow's own tool "hand_over"
      Then the call runs, and the human is not asked

      Examples:
        | setting      |
        | auto         |
        | accept-edits |
        | ask          |

    Scenario Outline: Under "<setting>", a question of the agent's own reaches the human, and goes back with their pick
      Given a Claude agent at work, under the setting "permissions: <setting>"
      And it asked the human "Which color?", with these options:
        | option | what it says |
        | Red    | Write Red    |
        | Blue   | Write Blue   |
      When the human picks "Blue"
      Then its question comes back with the answer "Blue"

      Examples:
        | setting      |
        | auto         |
        | accept-edits |
        | ask          |
        | bypass       |
