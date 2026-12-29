Feature: An agent is started with the model of its work, and says which one it runs with

  Rule: Claude Code is started with the model that the work comes to

    Scenario: A new agent
      Given a Claude agent whose work comes to the model "claude-haiku-5-5"
      When T-Flow tells the Claude agent "Go on."
      Then Claude Code is started with the model "claude-haiku-5-5", on a new session

    Scenario: An agent that is picked up from an earlier session
      Given a Claude agent that T-Flow picks up, whose work comes to the model "claude-haiku-5-5"
      When T-Flow tells the Claude agent "Go on."
      Then Claude Code is started with the model "claude-haiku-5-5", on the session that the agent had

    Scenario: With none named, the choice is left to Claude Code
      Given a Claude agent whose work comes to no model
      When T-Flow tells the Claude agent "Go on."
      Then Claude Code is started with no model named

  Rule: The model that T-Flow shows is the one that Claude Code says it runs

    Background:
      Given a Claude agent
      And T-Flow told the Claude agent "Go on."

    Scenario: Claude Code says it as a turn begins
      When Claude Code begins a turn with the model "claude-haiku-5-5"
      Then T-Flow is told of these models, one after the other:
        | claude-haiku-5-5 |

    Scenario: It says so when it goes over to another model by itself
      Given Claude Code began a turn with the model "claude-opus-5-6"
      When Claude Code goes over to the model "claude-sonnet-5-6" for the rest of the session
      Then T-Flow is told of these models, one after the other:
        | claude-opus-5-6   |
        | claude-sonnet-5-6 |

    Scenario: The model of the agent stays when only a subagent went over to another
      Given Claude Code began a turn with the model "claude-opus-5-6"
      When Claude Code goes over to the model "claude-sonnet-5-6" for a subagent alone
      Then T-Flow is told of these models, one after the other:
        | claude-opus-5-6 |
