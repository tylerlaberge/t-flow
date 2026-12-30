Feature: The human opens the Add work form, and shuts it again

  Scenario: The button "Add work" opens it, ready to be typed in
    Given the human is on the board
    When the human presses "Add work"
    Then the Add work form is open
    And the cursor is in its box "Describe the work"

  Scenario: The A key opens it
    Given the human is on the board
    When the human presses the key "a"
    Then the Add work form is open

  Scenario Outline: <what> shuts it, and adds nothing
    Given the human is in the Add work form
    And the human described the work as "Bump Node to 22"
    When the human presses <pressed>
    Then the Add work form is shut
    And there is no work on the board

    Examples:
      | what              | pressed              |
      | The button Cancel | "Cancel" in the form |
      | The button Close  | "Close" in the form  |
      | The Escape key    | the key "Escape"     |

  Scenario: "Start work" is off until there is something to start
    Given the human is in the Add work form
    And "Start work" is off
    When the human describes the work as "Bump Node to 22 and fix the Docker build"
    Then "Start work" is on
