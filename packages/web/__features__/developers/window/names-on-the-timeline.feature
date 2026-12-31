Feature: The timeline of a piece of work names its steps where each name has room

  Every step has a mark. Under the marks stand the names, in a window that is wide enough for them. It needs to
  be the wider, the more steps there are.

  Scenario: The names of a long flow go and come with the width of the window
    Given a window that is 1920 wide and 900 high
    And the flow "Twelve stages" of 12 stages, each with a step of the agent's and then a gate
    And the work "Hold the events API to a limit" on the flow "Twelve stages"
    And the work came to the step "Run the load profile 7"
    When the human opens the page of the work
    Then the timeline has the name of each of its 24 steps written out
    When the human makes the window 1440 wide
    Then the timeline has its 24 marks in view, and no names
    And the mark of the step "Run the load profile 7", when pointed at, names that step
    When the human makes the window 1920 wide
    Then the timeline has the name of each of its 24 steps written out

  Scenario Outline: A flow of five stages in a window <wide> wide and <high> high
    Given a window that is <wide> wide and <high> high
    And work that waits at the gate "Approve the plan"
    When the human opens the page of the work
    Then <the timeline>

    Examples:
      | wide | high | the timeline                                                 |
      | 720  | 600  | the timeline has the name of each of its 8 steps written out |
      | 719  | 600  | the timeline has its 8 marks in view, and no names           |
      | 720  | 599  | the timeline has its 8 marks in view, and no names           |
