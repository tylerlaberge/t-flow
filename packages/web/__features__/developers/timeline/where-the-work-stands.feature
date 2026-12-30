Feature: The timeline of a piece of work says where it stands

  On the board each row has the timeline of its work: a column for each stage of the flow, and under it a
  mark for each step. The words here are those that a screen reader says of it.

  Scenario: While its agent works
    Given work whose agent is on the step "Implement"
    When the human opens the board
    Then the timeline of the row "Rate-limit the events API per API key" says "GitHub issue flow: stage 3 of 5, Develop. Agent working: Implement."

  Scenario: At a gate
    Given work that waits at the gate "Review the tests"
    When the human opens the board
    Then the timeline of the row "Rate-limit the events API per API key" says "GitHub issue flow: stage 2 of 5, TDD. Waiting on you: Review the tests."

  Scenario: While its agent asks, once it has failed, and while it is paused
    Given an agent at work on "Asking"
    And the work came to the step "Implement"
    And that agent asks "Fix it here?", to be answered with "Yes" or "No"
    And work "Failed" whose agent failed with "API error 529: overloaded."
    And work "Paused" whose agent is paused
    When the human opens the board
    Then the timeline of the row "Asking" says "GitHub issue flow: stage 3 of 5, Develop. The agent is asking you a question: Implement."
    And the timeline of the row "Asking" has the step "Implement. Agent. Asking you a question."
    And the timeline of the row "Failed" says "GitHub issue flow: stage 1 of 5, Plan. Failed: Write the plan."
    And the timeline of the row "Failed" has the step "Write the plan. Agent. Failed."
    And the timeline of the row "Paused" says "GitHub issue flow: stage 1 of 5, Plan. Paused by you: Write the plan."
    And the timeline of the row "Paused" has the step "Write the plan. Agent. Paused by you."

  Scenario: Once the work is done
    Given work on the flow "Quick fix" that waits at the gate "Merge"
    And the human approved
    And the human is on the board
    When the human unfolds "Done today"
    Then the timeline of the row "Rate-limit the events API per API key" says "Quick fix flow: all 3 stages done."

  Scenario: From the second cycle on it says which one it is
    Given work that waits at the gate "Review the tests"
    And the human asked for changes with the note "Replays must keep their key."
    When the human opens the board
    Then the timeline of the row "Rate-limit the events API per API key" says "GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan."

  Scenario: It follows the work as that moves, with no need to load the page again
    Given an agent at work on "Rate-limit the events API"
    And the human is on the board
    And the timeline of the row "Rate-limit the events API" has the step "Write the plan. Agent. Working {time}."
    When its agent hands over "Plan written"
    Then the timeline of the row "Rate-limit the events API" has the step "Write the plan. Agent. Done in {time}."
    And the timeline of the row "Rate-limit the events API" has the step "Approve the plan. You. Waiting on you {time}."
