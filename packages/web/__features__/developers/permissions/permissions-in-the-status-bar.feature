Feature: The status bar says what agents may do without asking

  The settings decide that, for every repository. The human sees it on every view, and does not have to
  open a file.

  Rule: It is named as the settings name it

    Background:
      Given the settings give agents the permissions "auto"

    Scenario: The bar names it, and explains it to a pointer that rests on it
      When the human opens the board
      Then the status bar says "permissions auto"
      And a pointer that rests on it is told "auto mode finds safe"
      And "auto" is not drawn there in the color of a warning

    Scenario: It is there on the page of a piece of work
      Given work whose agent is on the step "Write the plan"
      When the human opens the page of the work
      Then the status bar says "permissions auto"

    Scenario: It is there on the flows
      When the human opens the Flows view
      Then the status bar says "permissions auto"

    Scenario: It is gone while T-Flow is away, since the next start may be with others
      Given the human is on the board
      And the status bar says "permissions auto"
      When T-Flow stops
      Then the status bar says "LINK LOST", and names no permissions

  Rule: The human is warned when agents may do everything

    Background:
      Given the settings give agents the permissions "bypass", and whoever starts T-Flow allows it

    Scenario: The bar says so in the color of a warning
      When the human opens the board
      Then the status bar says "permissions bypass"
      And a pointer that rests on it is told "no permission checks"
      And "bypass" is drawn there in the color of a warning

    Scenario: It does so in a narrow window too, with everything else that the bar can hold
      Given a window that is 1000 wide and 800 high
      And only 1 command that begins with "check all" may run at once
      And an agent runs "check all unit", and another waits to run "check all types"
      And Claude said that 28% of the 5-hour limit is used, and 40% of the weekly one
      When the human opens the board
      Then the status bar says of heavy commands "heavy 1/1 · 1 waiting"
      And the status bar says "permissions bypass"
      And all that it says of the permissions is in view
      And the page does not scroll sideways
