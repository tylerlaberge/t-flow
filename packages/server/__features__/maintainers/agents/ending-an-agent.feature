Feature: Nothing waits for an agent to end

  An agent that did the last step is still in the call that handed it over. That call waits until T-Flow has done
  all that the handover leads to, and one part of that is to end this very agent. If T-Flow waited for its end,
  neither would ever go on.

  Scenario: T-Flow goes on with other agents while one takes for ever to end
    Given agents that never come to their end
    And T-Flow told the agent of "work-1": "Merge it."
    When T-Flow ends the agent of "work-1"
    And T-Flow tells the agent of "work-2": "Write it."
    Then this happened to the agents, in this order:
      | the agent of "work-1" hears "Merge it." |
      | the agent of "work-1" is ended          |
      | the agent of "work-2" hears "Write it." |

  Scenario: The log tells of an agent that cannot be ended
    Given agents that cannot be ended, since they are gone already
    And T-Flow told the agent of "work-1": "Merge it."
    When T-Flow ends the agent of "work-1"
    Then the log of the agents says "The agent of "work-1" could not be stopped.", and nothing else
