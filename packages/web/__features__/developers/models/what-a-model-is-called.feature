Feature: What the app calls the model of work, and what it says of it

  The app knows "Opus 5.6", which is the default and which "opus" means now, and "Haiku 5.5", which "haiku"
  means.

  Rule: Until the agent has said its model, the work names the one that it will be started with

    Scenario: The one that was named
      Given work that is at work, for which the human named "haiku", and whose agent has not said its model yet
      Then the app calls its model "Haiku 5.5"

    Scenario: Or else the default
      Given work that is at work, for which nobody named a model, and whose agent has not said its model yet
      Then the app calls its model "Opus 5.6"

    Scenario: Finished work of which no model was kept names none: today's default may not have done it
      Given work that is done, of which no model was kept
      Then the app names no model for it

  Rule: A short name moves on to newer models, so what it meant is told apart from what runs

    Scenario: It means the model that runs
      Given work that is at work, for which its flow named "haiku", and whose agent runs with "claude-haiku-5-5"
      Then it says of that model "named by the flow"

    Scenario: It means another by now, while the work goes on
      Given work that is at work, for which the human named "opus", and whose agent runs with "claude-opus-5-5"
      Then it says of that model "Opus 5.6 was asked for"

    Scenario: That is not held against finished work: the name may have meant that model then
      Given work that is done, for which the human named "opus", and whose agent ran with "claude-opus-5-5"
      Then it says of that model "picked for this work"

  Rule: While the app does not know which models there are, it guesses nothing

    Scenario: The model goes by its id, and nothing is said of another
      Given the app does not know yet which models there are
      And work that is at work, for which the human named "haiku", and whose agent runs with "claude-haiku-5-5"
      Then the app calls its model "claude-haiku-5-5"
      And it says of that model "picked for this work"
