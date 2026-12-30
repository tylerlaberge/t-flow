Feature: T-Flow says where it was started, how it stands, and what waits for the human

  The app shows this around every view.

  Rule: It names the repository that it was started in

    Scenario: By the name that the repository has on GitHub
      When the human starts T-Flow
      Then T-Flow says of itself, among other things:
        | repository | quietloop/switchyard |
        | flowsFile  | ~/.t-flow/flows.yaml |
        | version    | 1000                 |
      And T-Flow says which folder the repository is in

    Scenario: By its folder when it has no remote
      Given the repository has no remote
      When the human starts T-Flow
      Then T-Flow says of itself, among other things:
        | repository | switchyard |

  Rule: It says since when it runs

    Scenario: It says the same moment each time that it is asked
      Given T-Flow has said when it was started
      Then T-Flow says that it was started at that moment

    Scenario: After a restart that is later
      Given T-Flow has said when it was started
      When T-Flow restarts
      Then T-Flow says that it was started later than that

  Rule: It counts the agents that run and the work that waits for the human

    Scenario: With no work there is nothing to count
      When the human starts T-Flow
      Then 0 of 4 agents run, and 0 pieces of work wait in the queue
      And T-Flow says that no work waits for the human
      And T-Flow says that no tokens and no dollars were used today

    Scenario: Agents are counted against the limit of the settings
      Given there is room for 4 agents at once
      And an agent at work on "Rate-limit the events API per API key"
      And an agent at work on "CSV export for the delivery log"
      Then 2 of 4 agents run, and 0 pieces of work wait in the queue

    Scenario: A gate, a question and a failure wait for the human, and an agent at work does not
      Given work "Rate-limit the events API per API key" that waits at the gate "Approve the plan"
      And an agent at work on "CSV export for the delivery log"
      And that agent asks "Stream it, or build it in memory?", to be answered with "Stream" or "In memory"
      And work "Bump Node to 22" whose agent failed with "API error 529: overloaded."
      And an agent at work on "Endpoint settings: validate the URL"
      Then T-Flow says that 3 pieces of work wait for the human

  Rule: It says what it checked at its start

    Scenario: That agents can run, that git can make worktrees, and how many agents may run
      When the human starts T-Flow
      Then T-Flow says of its checks, in this order:
        | check | is well | what it says                   |
        | agent | yes     | puppet agents, driven by tests |
        | git   | yes     | git worktrees ready            |
        | limit | yes     | up to 4 agents at once         |
