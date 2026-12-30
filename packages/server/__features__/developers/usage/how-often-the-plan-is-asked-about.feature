Feature: T-Flow asks Claude Code again and again how much of the plan is used

  Everything the human does with Claude counts against the limits, so they move by themselves. A process of an
  agent can be asked, with no call to the model. While no agent runs, a process has to be started only to ask,
  so T-Flow asks less often.

  Claude Code answers that 28% of the 5-hour limit and 40% of the weekly one are used, unless a scenario says
  otherwise.

  Rule: It asks as soon as it starts, and then every two minutes, or every ten while no agent runs

    Scenario: The limits are shown as soon as Claude Code has answered
      When T-Flow starts, with no agent that runs
      Then T-Flow shows that 28% of the 5-hour limit and 40% of the weekly one are used

    Scenario: While an agent runs, its process is asked every two minutes
      Given an agent runs
      When T-Flow starts to ask, and 6 minutes pass
      Then the process of the agent was asked 4 times how much of the plan is used
      And no process was started only to ask

    Scenario: While no agent runs, a process is started to ask it every ten minutes
      When T-Flow starts to ask, and 20 minutes pass
      Then 3 processes were started only to ask

    Scenario: Once T-Flow stops, it neither asks nor shows an answer that was on its way
      Given an agent runs
      And T-Flow asked its process, and stopped before the answer came
      When another 20 minutes pass
      Then the process of the agent was asked 1 time how much of the plan is used
      And no process was started only to ask
      And T-Flow showed nothing of the plan, not even that it does not know

  Rule: An answer that does not come is let pass once, and then the old one is shown no more

    Background:
      Given an agent runs

    Scenario: After one, the limits stand as they were
      Given T-Flow asked, and shows that 28% of the 5-hour limit and 40% of the weekly one are used
      And Claude Code answers no more
      When another 2 minutes pass
      Then T-Flow shows that 28% of the 5-hour limit and 40% of the weekly one are used

    Scenario: After a second they are not known, which the log says once, however long that lasts
      Given T-Flow asked, and shows that 28% of the 5-hour limit and 40% of the weekly one are used
      And Claude Code answers no more
      When another 8 minutes pass
      Then T-Flow shows that it does not know how much of the plan is used
      And the log says "Claude Code did not say how much of the plan is used.", and nothing else

    Scenario: They are shown again once an answer comes
      Given Claude Code answers no more
      And T-Flow asked twice, and shows that it does not know how much of the plan is used
      And Claude Code answers again
      When another 2 minutes pass
      Then T-Flow shows that 28% of the 5-hour limit and 40% of the weekly one are used

    Scenario: A process that never answers is not waited for: T-Flow asks again after it gave up on it
      Given Claude Code never comes to an answer
      When T-Flow starts to ask, and 3 minutes pass
      Then the process of the agent was asked 2 times how much of the plan is used
