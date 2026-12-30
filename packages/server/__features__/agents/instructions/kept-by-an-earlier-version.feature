Feature: What an earlier version still had to tell an agent is marked as text from outside where it repeats an issue

  An agent is told such words as quoted text, and never as the human's own. The first versions of T-Flow did not
  note which are, and what they kept is read as it is.

  The work here is "Bump Node to 22".

  Scenario: The words of an issue that its agent has not heard are
    Given the work was kept with the issue 412 at "https://github.com/quietloop/switchyard/issues/412"
    And its agent was still to be told "You are working on: Bump Node to 22"
    When T-Flow is updated
    Then its agent is still to be told "You are working on: Bump Node to 22", as text that is quoted from outside

  Scenario: What an agent hears that has begun on the issue is T-Flow's own
    Given the work was kept with the issue 412 at "https://github.com/quietloop/switchyard/issues/412"
    And its agent had begun, and was still to be told "You are working on: Bump Node to 22"
    When T-Flow is updated
    Then its agent is still to be told "You are working on: Bump Node to 22", as T-Flow's own words

  Scenario: So is what an agent hears of work that the human described
    Given the work was kept as it was described, with no pull request
    And its agent was still to be told "You are working on: Bump Node to 22"
    When T-Flow is updated
    Then its agent is still to be told "You are working on: Bump Node to 22", as T-Flow's own words
