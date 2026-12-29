Feature: No call reaches Claude before the human trusts the repository

  An agent runs what a repository brings, and a stranger may have written that. Nothing moves on the board before
  the human trusts the repository, so nothing should ask for an agent there. Should it be asked for all the
  same, by a mistake in T-Flow, this is the last door on the way to Claude, and it is shut.

  Rule: While the human does not trust it

    Background:
      Given a repository that the human does not trust

    Scenario: No agent is started
      When an agent is to be started in it
      Then that is refused, since the repository is not trusted
      And there is no agent in it

    Scenario: No agent from before is picked up
      When an agent from before is to be picked up in it
      Then that is refused, since the repository is not trusted
      And there is no agent in it

    Scenario: Claude is not asked to write a flow
      When Claude is to write a flow, asked "Write a flow."
      Then that is refused, since the repository is not trusted
      And Claude was asked for nothing

    Scenario: T-Flow can still say whether agents could run, and with which models
      Then T-Flow says that agents could run
      And T-Flow names the models that they could run with

  Rule: Once the human trusts it, the door is open

    Background:
      Given a repository that the human trusts

    Scenario: An agent is started
      When an agent is to be started in it
      Then there is an agent in it

    Scenario: An agent from before is picked up
      When an agent from before is to be picked up in it
      Then there is an agent in it

    Scenario: Claude is asked to write a flow
      When Claude is to write a flow, asked "Write a flow."
      Then Claude was asked "Write a flow."
