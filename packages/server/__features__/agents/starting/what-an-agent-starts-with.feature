Feature: What Claude Code is started with for an agent

  T-Flow starts Claude Code in the worktree of the work, much as the developer would start it there, and tells
  the agent in a few words what T-Flow is and how it works in it.

  Scenario: An agent has the skills, agents and plugins of the developer and the project, and none of T-Flow's
    Given a Claude agent
    When T-Flow tells the Claude agent "Go on."
    Then Claude Code reads the settings of the developer, those of the project, and those that the project keeps out of git
    And T-Flow gives it no plugin

  Scenario: It is told which commands are heavy, and how many may run at once, so that it expects to wait
    Given 3 of the heavy commands "moon check" and "npm test" may run at once
    And a Claude agent
    When T-Flow tells the Claude agent "Go on."
    Then it was told of the heavy commands "These are heavy: `moon check`, `npm test`. Over all agents no more than 3 of them run at once"
