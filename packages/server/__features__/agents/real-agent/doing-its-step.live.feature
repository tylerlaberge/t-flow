Feature: A real agent does its step, and hands it over through T-Flow

  In every other feature the scenario says what an agent does. Here Claude does it, by itself, from what T-Flow
  told it. That Claude understands it, and that its tools reach T-Flow, is what no other feature can show.

  Background:
    Given a real agent at work on "Write a greeting", by the flow "Hand over"

  Scenario: It works in its own worktree, and what it hands over waits for the human
    When the real agent has come to the gate "Check the file"
    Then the handoff to judge is "hello.txt written"
    And the file "hello.txt" of its worktree says "hello", and nothing else

  Scenario: The session has the file that it wrote, its handoff and what that has cost
    When the real agent has come to the gate "Check the file"
    Then the session has a finished tool call that names "hello.txt"
    And the session has a handoff
    And the work says that the model has read tokens for it

  Scenario: T-Flow says how full its context is, and how much of the plan is used
    When the real agent has come to the gate "Check the file"
    Then the work says that the context holds tokens, of a window of at least 200000
    And T-Flow says how much of the 5-hour limit is used, and how much of the weekly one

  Scenario: It is told the note that the human approves with, and acts on it
    Given the real agent has come to the gate "Check the file"
    And the human approved with the note "The word is: marmalade"
    When the real agent has come to the gate "Check the note"
    Then the file "hello.txt" of its worktree has "marmalade" in it
