Feature: A message to an agent that is not at work is kept until it is

  Scenario: Work in the queue has it when its agent starts
    Given there is room for 1 agent at once
    And an agent at work on "Rate-limit the events API per API key"
    And work "CSV export for the delivery log" that waits in the queue
    When the human writes "Stream it: the log can be millions of rows." to the agent
    Then that message is queued
    When the agent of "Rate-limit the events API per API key" hands over "Plan written"
    Then its agent is working
    And its agent has read these messages of the human:
      | Stream it: the log can be millions of rows. |

  Scenario: Paused work has it when the human resumes it
    Given work whose agent is on the step "Write the plan"
    And that agent is paused
    When the human writes "Per API key, not per workspace." to the agent
    Then that message is queued
    And its agent has read no message
    When the human resumes the work
    Then its agent has read these messages of the human:
      | Per API key, not per workspace. |

  Scenario: Failed work has it when the human tries again
    Given work "Rate-limit the events API per API key" whose agent failed with "API error 529: overloaded."
    When the human writes "Try again with the smaller model." to the agent
    Then that message is queued
    When the human retries the work
    Then its agent has read these messages of the human:
      | Try again with the smaller model. |
