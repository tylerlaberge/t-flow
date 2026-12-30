Feature: The human describes the work in the Add work form

  The form asks for the work in words where the flow takes a description. The flow here is "GitHub
  issue", whose first step is "Write the plan".

  Scenario: The work goes on the board under its first line, with its agent on the first step
    Given the human is in the Add work form
    And the human described the work like this:
      """
      Bump Node to 22 and fix the Docker build

      The image still installs Node 20.
      """
    When the human starts the work
    Then the Add work form is shut
    And "In flight" has the row "Bump Node to 22 and fix the Docker build", which says "Agent"
    And the row "Bump Node to 22 and fix the Docker build" contains the words "Write the plan"
    And the row "Bump Node to 22 and fix the Docker build" does not contain the word "described"

  Scenario: The form says that the first line becomes the title
    When the human is in the Add work form
    Then the form contains the words "The first line becomes its title."

  Scenario: Command and Enter start the work from the keyboard
    Given the human is in the Add work form
    And the human described the work as "Bump Node to 22 and fix the Docker build"
    And "Start work" is on
    When the human presses Command and Enter in the description, or Control and Enter where there is no Command
    Then "In flight" has the row "Bump Node to 22 and fix the Docker build", which says "Agent"

  Scenario: What the human adds for the agent is told to it
    Given the human is in the Add work form
    And the human described the work as "Bump Node to 22 and fix the Docker build"
    And the human added for the agent "Keep the Alpine base image."
    When the human starts the work
    Then "In flight" has the row "Bump Node to 22 and fix the Docker build", which says "Agent"
    And the agent of "Bump Node to 22 and fix the Docker build" was told "The human added: Keep the Alpine base image."

  Rule: The form says when the work will start

    Scenario: With an agent free, it starts now
      Given there is room for 4 agents at once
      When the human is in the Add work form
      Then the form says of the start "0 of 4 agents are running. This starts now."

    Scenario: With every agent busy, it queues, and the form says where
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API per API key"
      When the human is in the Add work form
      Then the form says of the start "1 of 1 agents are running. This starts as #1 in the queue, when one is free."

    Scenario: Work that is started while every agent is busy is on the board as queued
      Given there is room for 1 agent at once
      And an agent at work on "Rate-limit the events API per API key"
      And the human is in the Add work form
      And the human described the work as "Bump Node to 22"
      When the human starts the work
      Then "In flight" has the row "Bump Node to 22", which says "Queued"
