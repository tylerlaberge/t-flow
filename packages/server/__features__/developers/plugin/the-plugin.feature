Feature: T-Flow is a plugin of Claude Code that only starts T-Flow

  Scenario: It gives Claude Code one skill, the one that starts T-Flow
    Then the only skill of the plugin is "flow-state"
    And that skill has Claude Code start T-Flow

  Scenario: It gives Claude Code no agent, since how work is done and reviewed is for the human's flows to say
    Then the plugin has no agents

  Scenario: It names no version, so that every commit reaches those who installed it
    Claude Code tells one version of a plugin from the next by the version that it names, and by the commit when
    it names none. With one written down, everybody would stay on the copy that they have until it is changed.

    Then neither "plugin.json" nor "marketplace.json" names a version of the plugin
