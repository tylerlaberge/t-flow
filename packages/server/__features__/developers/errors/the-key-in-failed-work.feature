Feature: Work that failed does not give T-Flow's key away, neither to the app nor to its agent

  Why work failed is on its page and in its session, and is kept. The agent that is tried again is told of it
  too. As everywhere, {key} stands for the key of T-Flow, which a program may print as it fails.

  Rule: A worktree that could not be made anew

    Background:
      Given work "Bump Node to 22" whose agent failed with "The network is down."
      And somebody deleted the worktree of the work
      And a hook of the repository that says "Opened with {key}, as told", and fails whenever git makes a worktree

    Scenario: The reason says that there was a key, and not which
      When the human retries the work
      Then the reason why the work failed has the words "Opened with (a key of T-Flow), as told"
      And "{key}" is nowhere in the work and its session

    Scenario: The agent that is tried again is not told the key
      Given the human retried it in vain
      And the hook of the repository lets git make worktrees again
      When the human retries the work
      Then the last thing its agent was told contains, one after the other:
        | Your last run stopped with an error:    |
        | Opened with (a key of T-Flow), as told |
      And "{key}" is nowhere in the work and its session

  Rule: Whatever else holds an agent up

    Scenario: An agent that stopped with the key in its words
      Given an agent at work on "Bump Node to 22"
      When its agent fails, and says "Opened with {key}, as told"
      Then the reason why the work failed has the words "Opened with (a key of T-Flow), as told"
      And "{key}" is nowhere in the work and its session

    Scenario: A message at a gate that cannot reach the agent
      Given work "Bump Node to 22" that waits at the gate "Approve the plan"
      And somebody deleted the worktree of the work
      And a hook of the repository that says "Opened with {key}, as told", and fails whenever git makes a worktree
      When the human writes "Use the LTS." to the agent
      Then the refusal has the words "Opened with (a key of T-Flow), as told"
      And "{key}" is nowhere in the refusal
