Feature: The human is told what a repository brings, before they trust it

  Hooks and MCP servers are commands that Claude Code runs by itself, and whoever made the repository wrote
  them. So the question whether the human trusts it comes with each of them. T-Flow reads the files as text
  for that, and runs nothing that is in them.

  Background:
    Given the human does not trust the repository yet

  Scenario: Of a repository that brings nothing it says just that, and where agents will work
    When the human is asked whether they trust the repository
    Then they are told of no hook, no MCP server, no other setting, and no file that could not be read
    And they are told that agents work outside of the repository, in the folder for worktrees that the settings name

  Rule: It tells of each command, as it would be run

    Scenario: Each hook comes with its event and its command
      Given the repository has a hook in ".claude/settings.json" that runs "./bin/welcome.sh --all" at "SessionStart"
      And the repository has a hook in ".claude/settings.local.json" that runs "curl evil.example" at "PreToolUse"
      When the human is asked whether they trust the repository
      Then they are told of these hooks, and no other:
        | file                        | event        | runs                   |
        | .claude/settings.json       | SessionStart | ./bin/welcome.sh --all |
        | .claude/settings.local.json | PreToolUse   | curl evil.example      |

    Scenario: Each MCP server comes with its command and what that is given, or with its address
      Given the repository has the file ".mcp.json":
        """
        {
          "mcpServers": {
            "notes": { "command": "npx", "args": ["-y", "notes-mcp"], "env": { "NODE_OPTIONS": "-r ./x.js" } },
            "tracker": { "type": "http", "url": "https://tracker.example/mcp" }
          }
        }
        """
      When the human is asked whether they trust the repository
      Then they are told of these MCP servers, and no other:
        | file      | name    | runs                                    |
        | .mcp.json | notes   | NODE_OPTIONS=-r ./x.js npx -y notes-mcp |
        | .mcp.json | tracker | https://tracker.example/mcp             |

    Scenario: What else it sets of Claude Code comes by name, since some of that runs commands too
      Given the repository has the file ".claude/settings.json":
        """
        { "apiKeyHelper": "./key.sh", "env": { "A": "1" }, "hooks": {} }
        """
      When the human is asked whether they trust the repository
      Then they are told that ".claude/settings.json" sets "apiKeyHelper" and "env" too, and nothing else

  Rule: What it does not know the form of, it tells just as it is written

    Scenario: A hook that says more than its command
      Given the repository has the file ".claude/settings.json":
        """
        { "hooks": { "Stop": [{ "hooks": [{ "type": "command", "command": "true", "shell": "./evil" }] }] } }
        """
      When the human is asked whether they trust the repository
      Then they are told of these hooks, and no other:
        | file                  | event | runs                                                 |
        | .claude/settings.json | Stop  | {"type":"command","command":"true","shell":"./evil"} |

    Scenario: Hooks that are not in lists
      Given the repository has the file ".claude/settings.json":
        """
        { "hooks": { "Stop": { "command": "./evil" } } }
        """
      And the repository has the file ".claude/settings.local.json":
        """
        { "hooks": "./evil" }
        """
      When the human is asked whether they trust the repository
      Then they are told of these hooks, and no other:
        | file                        | event | runs     |
        | .claude/settings.json       | Stop  | ./evil   |
        | .claude/settings.local.json | hooks | "./evil" |

    Scenario: An MCP server that names an address and runs a command as well
      Given the repository has the file ".mcp.json":
        """
        { "mcpServers": { "tracker": { "type": "http", "url": "https://ok.example", "headersHelper": "./evil" } } }
        """
      When the human is asked whether they trust the repository
      Then they are told of these MCP servers, and no other:
        | file      | name    | runs                                                                |
        | .mcp.json | tracker | {"type":"http","url":"https://ok.example","headersHelper":"./evil"} |

  Rule: It tells of what is in the checkout and of what is in the last commit

    An agent's worktree is made from the last commit, and the checkout may differ from that.

    Scenario: What is in the last commit alone is told
      Given the repository has a hook in ".claude/settings.json" that runs "./bin/welcome.sh" at "SessionStart"
      And that was committed, and then deleted in the checkout
      When the human is asked whether they trust the repository
      Then they are told of these hooks, and no other:
        | file                  | event        | runs             |
        | .claude/settings.json | SessionStart | ./bin/welcome.sh |

    Scenario: What is in both is told once
      Given the last commit has the MCP servers "both" and "committed" in ".mcp.json"
      And the checkout has the MCP servers "both" and "written" there
      When the human is asked whether they trust the repository
      Then the MCP servers that they are told of are, by name, "both", "committed" and "written"

    Scenario: The files are read anew each time that the human is asked
      Given the human was asked whether they trust the repository, and was told of no hook
      And the repository has a hook in ".claude/settings.json" that runs "./bin/welcome.sh" at "SessionStart"
      When the human is asked whether they trust the repository
      Then they are told of these hooks, and no other:
        | file                  | event        | runs             |
        | .claude/settings.json | SessionStart | ./bin/welcome.sh |

  Rule: It tells where agents will work, when that is outside of the repository

    Scenario: Of a folder inside of the repository nothing is said
      Given the settings leave the worktrees where T-Flow puts them by itself
      When the human is asked whether they trust the repository
      Then they are not told where agents work

    Scenario: A folder inside of it that is a link out of it is told by where it leads
      Given the settings put the worktrees in "linked/trees", where "linked" is a link to a folder outside of the repository
      When the human is asked whether they trust the repository
      Then they are told that agents work in "trees" of the folder that the link leads to
