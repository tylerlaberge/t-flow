Feature: T-Flow works outside of any repository as well

  Rule: All the human's work is there

    Scenario: It takes up the agents of every repository
      Given an agent at work on "Rate-limit the events API"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      When T-Flow is stopped, and started in a folder that is in no repository
      Then all work stands like this:
        | work                                    | state   |
        | Rate-limit the events API               | working |
        | Round half to even in the trial balance | working |
      And every piece of work says that it was taken up again
      And the agent of "Round half to even in the trial balance" goes on
      And the last lines that T-Flow printed are:
        | T-Flow is listening at {address} |
        | Open it at {address}/?key={key}  |
      And T-Flow has printed nothing of a repository that is not trusted since it started there

    Scenario: It names no repository as the one that the human is in, and still counts the work of all
      Given work that waits at the gate "Approve the plan"
      And an agent at work on "Round half to even in the trial balance" in quietloop/ledger
      When T-Flow is stopped, and started in a folder that is in no repository
      Then T-Flow says this of itself, asked from each of these repositories:
        | asked from | repository | folder | agents that run | in the queue | work that needs the human |
        | none       | none       | none   | 1 of 4          | 0            | 1                         |
      And it does not say whether any repository is trusted

  Rule: Before it was ever opened in a repository, it has nowhere to work

    Background:
      Given T-Flow is started in a folder that is in no repository

    Scenario: It takes no work, and says how it can
      Then no repository is on the board there
      When the human adds work there
      Then the request is refused with status 400 and the code "repository_needed"
      And the refusal says "There is no repository on the board yet. Run t-flow start in a git repository."

    Scenario: What it checks at its start is of the machine alone
      Then T-Flow has checked these there, and nothing else:
        | agent |
        | limit |
