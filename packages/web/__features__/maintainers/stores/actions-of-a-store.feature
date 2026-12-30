Feature: An action of a store can be handed to a button as it is

  A component writes onClick={board.toggleDone}, with no function around it. The action is then called without
  its store before the dot, and has to know it all the same.

  Scenario Outline: "<action>" still acts on its store
    Given the stores of an app that has work to show
    When "<action>" is taken from its store, and called by itself
    Then in that store <what> is unfolded

    Examples:
      | action               | what                     |
      | board.toggleDone     | the section "Done today" |
      | attention.toggleList | the list of what waits   |
