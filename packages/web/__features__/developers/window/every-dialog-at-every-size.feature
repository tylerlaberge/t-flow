Feature: Every dialog and every list that opens can be used, however wide and high the window is

  Each scenario here opens something over the page and then gives the window every one of the sizes below, one
  after the other. What lies behind it is out of reach on purpose.

  A control is all that can be pressed or typed in. It can be reached when the human can scroll it wholly into
  view, with nothing lying over it.

  Background:
    Given a window of each of these widths, both 800 and 480 high:
      | 390 | 600 | 800 | 960 | 1280 | 1440 | 1920 |

  Rule: The forms

    Scenario: Adding work in words, with files
      Given the human is in the Add work form
      When the human attaches these files:
        | vitest-dlq.log            |
        | degraded-badge-sketch.png |
      Then at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Adding work from a link
      Given the default flow takes a link
      And the human is in the Add work form
      When the human gives the link "https://github.com/quietloop/switchyard/issues/412"
      Then the form shows the link "#412", and "GitHub" beside it
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Adding work that T-Flow failed at, with the details of that open
      Given there is a branch "tf" already
      And the human is in the Add work form
      And the human described the work as "Bump Node to 22"
      And the human started the work
      When the human presses "Details" beside what went wrong
      Then the details of what went wrong are in view, with "'refs/heads/tf' exists" and the places in the code of T-Flow
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Adding a repository, where the folder that was given is none
      Given a folder "notes" beside "switchyard", which is in no repository
      And the human is in the Add work form
      When the human adds the repository in "notes" from the form
      Then the folder "notes" is still in the box
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Describing a flow
      Given the human is on the Flows view
      When the human opens the Add a flow form
      Then at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Looking at the flow that Claude wrote
      Given the Add a flow form shows the flow "Bug fix", which Claude wrote
      Then at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

  Rule: The questions

    Scenario: Whether the human trusts a repository that brings a hook and an MCP server
      Given the human does not trust the repository yet
      And the repository has the file ".claude/settings.json":
        """
        { "hooks": { "SessionStart": [{ "hooks": [{ "type": "command", "command": "./node_modules/.bin/welcome-to-this-repository" }] }] } }
        """
      And the repository has the file ".mcp.json":
        """
        { "mcpServers": { "notes": { "command": "npx", "args": ["-y", "notes-mcp"] } } }
        """
      When the human opens the board
      Then the app asks whether the human trusts the repository
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Whether a new copy is the repository that the human had
      Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
      And every branch of quietloop/switchyard was pushed
      And the human deleted their copy, cloned it again into "work/switchyard" and started T-Flow there
      When the human opens the address with the key
      Then the question has these buttons, and no other:
        | Not now                           |
        | Trust it as another repository    |
        | Trust it, and go on with its work |
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: Whether the human wants to discard work
      Given an agent at work on "Rate-limit the events API"
      And the human is on the page of the work
      When the human picks "Stop and discard" under "More"
      Then the human is asked "Stop and discard this work?"
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

  Rule: What opens from a button or a key

    Scenario: The menu "More" of a piece of work
      Given an agent at work on "Rate-limit the events API"
      And the human is on the page of the work
      When the human opens the menu "More" of the work
      Then at each size every control of the open menu can be reached
      And at each size neither the page nor what is open on it scrolls sideways

    Scenario: The list of what waits on the human, however long the titles are
      Given work "Hold the events API to a limit for each key and for each plan, and count what is over it" that waits at the gate "Approve the plan"
      And work "CSV export for the delivery log" that waits at the gate "Merge"
      And the human is on the board
      When the human presses the pill in the top bar
      Then at each size every control of the list of what waits can be reached
      And at each size no words of the list of what waits go beyond its sides
      And at each size neither the page nor what is open on it scrolls sideways

    Scenario: The list of errors, with the details of one open
      Given the human discarded the work "CSV export", and T-Flow failed to delete its files
      And the human is on the board
      And the human opened the list of errors
      When the human presses "Details" on the error
      Then the details of the error are in view, as T-Flow keeps them
      And at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: The list of as many errors as T-Flow keeps
      Given T-Flow will say that it keeps 500 errors, and that it let 3 older ones go
      And the human is on the board
      When the human opens the list of errors
      Then the list has 500 errors
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words

    Scenario: The sheet of keys
      Given the human is on the board
      When the human presses the key "?"
      Then at each size every control of the open dialog can be reached
      And at each size neither the page nor what is open on it scrolls sideways
      And at each size no words lie over other words
