Feature: Work runs with the model that is named nearest to it

  The human can pick a model for a piece of work, a flow can name one for all of its work, and the settings one
  for every agent. The work's own wins, then that of its flow, then that of the settings. Where nobody names
  one, Claude Code picks, which is Opus 5.6 here.

  Background:
    Given these flows, each with a step of the agent's and then a gate:
      | flow    | model | default |
      | Feature |       | yes     |
      | Chore   | haiku |         |

  Rule: While the settings name none

    Scenario: Nobody named one: Claude Code picks
      When the human adds the work "Bump Node to 22" to the flow "Feature"
      Then the work says of its model:
        | named | named by | its agent runs with |
        |       |          | claude-opus-5-6     |

    Scenario: The human picked one
      When the human adds the work "Bump Node to 22" to the flow "Feature", with the model "claude-haiku-5-5"
      Then the work says of its model:
        | named            | named by  | its agent runs with |
        | claude-haiku-5-5 | the human | claude-haiku-5-5    |

    Scenario: Its flow names one
      When the human adds the work "Bump Node to 22" to the flow "Chore"
      Then the work says of its model:
        | named | named by | its agent runs with |
        | haiku | its flow | claude-haiku-5-5    |

    Scenario: The human picked another than its flow names
      When the human adds the work "Bump Node to 22" to the flow "Chore", with the model "claude-sonnet-5-6"
      Then the work says of its model:
        | named             | named by  | its agent runs with |
        | claude-sonnet-5-6 | the human | claude-sonnet-5-6   |

  Rule: While the settings name one

    Background:
      Given the settings name the model "claude-sonnet-5-6"

    Scenario: Neither the work nor its flow names one
      When the human adds the work "Bump Node to 22" to the flow "Feature"
      Then the work says of its model:
        | named             | named by     | its agent runs with |
        | claude-sonnet-5-6 | the settings | claude-sonnet-5-6   |

    Scenario: The human picked another
      When the human adds the work "Bump Node to 22" to the flow "Feature", with the model "claude-opus-5-6"
      Then the work says of its model:
        | named           | named by  | its agent runs with |
        | claude-opus-5-6 | the human | claude-opus-5-6     |

    Scenario: Its flow names another
      When the human adds the work "Bump Node to 22" to the flow "Chore"
      Then the work says of its model:
        | named | named by | its agent runs with |
        | haiku | its flow | claude-haiku-5-5    |
