Feature: The human is told of each file that T-Flow could not read

  A file may be broken, or made to be hard to read. T-Flow then does not know what the repository brings, and
  says so of that file, so that the human can look at it themselves.

  Background:
    Given the human does not trust the repository yet

  Scenario Outline: A file is named, with why it could not be read: <what>
    Given the repository has the file "<file>", which says '<text>'
    When the human is asked whether they trust the repository
    Then they are told that "<file>" could not be read, since "<why>"

    Examples:
      | what                           | file                  | text              | why                              |
      | JSON that breaks off           | .mcp.json             | { "mcpServers":   | it is not valid JSON             |
      | a list in place of settings    | .claude/settings.json | [ "hooks" ]       | it is not in a form T-Flow knows |
      | JSON that names no MCP servers | .mcp.json             | { "servers": {} } | it is not in a form T-Flow knows |

  Scenario: The others are told of all the same
    Given the repository has the file ".mcp.json", which says '{ "mcpServers": '
    And the repository has a hook in ".claude/settings.json" that runs "./bin/bye.sh" at "Stop"
    When the human is asked whether they trust the repository
    Then they are told that ".mcp.json" could not be read, since "it is not valid JSON"
    And they are told of these hooks, and no other:
      | file                  | event | runs         |
      | .claude/settings.json | Stop  | ./bin/bye.sh |

  Rule: No file can keep T-Flow busy

    Scenario: One that never ends is not waited for
      Given the repository has a link ".mcp.json" that leads to "/dev/zero"
      When the human is asked whether they trust the repository
      Then they are told that ".mcp.json" could not be read, since "it is not a file"

    Scenario: One that is a folder is named
      Given the repository has a folder ".mcp.json"
      When the human is asked whether they trust the repository
      Then they are told that ".mcp.json" could not be read, since "it is not a file"

    Scenario: One of more than a megabyte is named
      Given the repository has a file ".mcp.json" of 1 byte more than a megabyte
      When the human is asked whether they trust the repository
      Then they are told that ".mcp.json" could not be read, since "it is too large"

    Scenario: So is one that is that large in the last commit alone
      Given the repository has a file ".mcp.json" of 1 byte more than a megabyte
      And that was committed, and then written anew as '{ "mcpServers": {} }'
      When the human is asked whether they trust the repository
      Then they are told that ".mcp.json" could not be read, since "it is too large"

    Scenario: A link that leads nowhere is no file, and nothing is said of it
      Given the repository has a link ".claude/settings.json" that leads to "/nowhere/at/all"
      When the human is asked whether they trust the repository
      Then they are told of no hook, no MCP server, no other setting, and no file that could not be read
