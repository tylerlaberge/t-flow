Feature: Until the human trusts a repository, they can only look at it

  An agent works in a repository as Claude Code does: it runs the hooks that the repository brings, starts
  its MCP servers and follows its instructions. Whoever cloned the repository may have written none of that.
  So T-Flow asks them once whether they trust it, and changes nothing there until they say so.

  In what T-Flow prints, {address} stands for where it listens, such as http://localhost:4317, and {key} for
  its key.

  Rule: In a repository that T-Flow never worked in

    Background:
      Given the human does not trust the repository yet

    Scenario: T-Flow starts there, and says that the app asks
      When the human starts T-Flow
      Then quietloop/switchyard is not trusted
      And T-Flow printed these lines, and no other:
        | This repository is not trusted yet: the app asks you before any agent runs in it. |
        | T-Flow is listening at {address}                                                  |
        | Open it at {address}/?key={key}&in=switchyard                                     |

    Scenario: The human can look at all that there is
      When the human starts T-Flow
      Then T-Flow has these flows, in this order:
        | flow            |
        | GitHub issue    |
        | Quick fix       |
        | Hardened change |
      And T-Flow says that up to 4 agents may run at once
      And T-Flow names models for agents to run with
      And there is no work on the board
      And T-Flow serves the page of the app

    Scenario: It takes no work, and makes nothing for it
      When the human adds work described as "Write a greeting"
      Then the request is refused with status 403 and the code "not_trusted"
      And there is no work, no branch and no worktree

    Scenario: It takes no file either
      When the human sends the file "vitest-dlq.log", to attach it to something later
      Then the request is refused with status 403 and the code "not_trusted"

  Rule: In one that has work, and that the human has moved to another folder since

    They trusted it where it was. T-Flow asks them once more about where it is now.

    Scenario: The work is shown as it was left, and its agent does not go on
      Given an agent at work on "CSV export for the delivery log"
      When T-Flow is stopped, and started in the folder that the human has moved the repository to
      Then quietloop/switchyard is not trusted
      And no work says that it was taken up again
      And the board and every session are as they were before

    Scenario: Once the human trusts the repository, the work is taken up
      Given there is room for 1 agent at once
      And work "Rate-limit the events API per API key" that waits at the gate "Approve the plan"
      And an agent at work on "CSV export for the delivery log"
      And work "Bump Node to 22" that waits in the queue
      And T-Flow was stopped, and started in the folder that the human had moved the repository to
      When the human trusts the repository
      Then the work "CSV export for the delivery log" is now working
      And "CSV export for the delivery log" is the only work that says it was taken up again
      And the last thing the agent of "CSV export for the delivery log" was told contains "restarted"
      And the work "Rate-limit the events API per API key" is now waiting
      And the work "Bump Node to 22" is now queued
      And T-Flow says of what it took over: 1 resumed, 0 that wait for an answer, 1 at an open gate

    Scenario: Nothing of it changes before that, whatever is asked
      Given work "Rate-limit the events API per API key" that waits at the gate "Approve the plan"
      And an agent at work on "CSV export for the delivery log"
      And its agent asked to be allowed "Bash git push"
      And T-Flow was stopped, and started in the folder that the human had moved the repository to
      When each of these is asked of T-Flow:
        | of the work                           | to                            |
        | Rate-limit the events API per API key | approve it                    |
        | Rate-limit the events API per API key | ask for changes               |
        | CSV export for the delivery log       | allow the call once           |
        | CSV export for the delivery log       | tell its agent "Go on."       |
        | CSV export for the delivery log       | take back a message           |
        | CSV export for the delivery log       | send a queued message now     |
        | CSV export for the delivery log       | pause it                      |
        | CSV export for the delivery log       | resume it                     |
        | CSV export for the delivery log       | interrupt its agent           |
        | CSV export for the delivery log       | retry it                      |
        | CSV export for the delivery log       | start it now                  |
        | CSV export for the delivery log       | attach the file               |
        | CSV export for the delivery log       | discard it                    |
        | CSV export for the delivery log       | take in that its agent speaks |
      Then each is refused with status 403 and the code "not_trusted"
      And the board and every session are as they were before
