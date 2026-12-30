Feature: A browser that was not given the key shows nothing of the work, and how to get the key

  T-Flow runs agents on the human's machine, so it answers only who has its key. A browser has it from the
  address that `t-flow start` opens. Any other says what is missing.

  Scenario Outline: On the address of <view> it is told how to open T-Flow with the key, and nothing else
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the browser does not have the key
    When the human goes to the address of <view>
    Then the page says that it has no key, and that "t-flow status" prints the address with it
    And neither the work, the bars of the app nor any banner is to be seen

    Examples:
      | view           |
      | the board      |
      | the Flows view |
      | the work       |

  Scenario: It shows the board by itself once the address with the key was opened in another tab
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the browser does not have the key
    And the human went to the address of the board
    And the page says that it has no key, and that "t-flow status" prints the address with it
    When the human opens the address with the key in another tab
    Then "Needs you" has the row "Rate-limit the events API", which says "You"
    And the page does not say that it has no key

  Scenario: A page that is open says so once T-Flow has another key
    Given work "Rate-limit the events API" that waits at the gate "Approve the plan"
    And the human is on the board
    And the row "Rate-limit the events API" says "You"
    And T-Flow stopped
    And the file with the key was deleted
    When T-Flow is started again
    Then the page says that it has no key, and that "t-flow status" prints the address with it
    And neither the work, the bars of the app nor any banner is to be seen

  Scenario: A page that is open says so when what the human does is refused for want of the key
    Given work that waits at the gate "Approve the plan"
    And the human is on the page of the work
    And the button "Approve" under the handoff is on
    And the browser does not have the key any more
    When the human presses "Approve" under the handoff
    Then the page says that it has no key, and that "t-flow status" prints the address with it
